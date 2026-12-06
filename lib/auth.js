// Secure admin auth for Cloudflare Workers (WebCrypto only, no third-party).
//
// Env (server-only):
//   ADMIN_USERNAME       default "admin"
//   ADMIN_PASSWORD_HASH  pbkdf2$... or random-v1$... for a generated high-entropy password
//   ADMIN_PASSWORD       bootstrap fallback only; remove after hash is set
//   SESSION_SECRET       required; 32+ random chars
//   COOKIE_INSECURE=1    local dev only, if the browser drops the Secure cookie
//
// Session: signed HMAC cookie, HttpOnly + Secure (prod) + SameSite=Lax.
// CSRF:    per-session HMAC token, required on every admin mutation.

import { getDB } from "./cf.js";

export const COOKIE_NAME = "admin_session";
export const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days

const enc = new TextEncoder();
const dec = new TextDecoder();

// ---------- env ----------

function env(name, fallback = "") {
  const v = globalThis.process?.env?.[name];
  return v == null ? fallback : String(v);
}

function sessionSecret() {
  const s = env("SESSION_SECRET");
  if (!s) throw new Error("SESSION_SECRET_NOT_CONFIGURED");
  return s;
}

export function adminConfigured() {
  const hasPassword = !!(env("ADMIN_PASSWORD_HASH") || env("ADMIN_PASSWORD"));
  return hasPassword && !!env("SESSION_SECRET");
}

export function adminUsername() {
  return env("ADMIN_USERNAME", "admin");
}

// ---------- encoding / crypto ----------

function bytesToB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function b64ToBytes(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function b64urlEncode(text) {
  return bytesToB64(enc.encode(text))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function b64urlDecode(text) {
  const pad = text.length % 4 ? "=".repeat(4 - (text.length % 4)) : "";
  return dec.decode(b64ToBytes(text.replace(/-/g, "+").replace(/_/g, "/") + pad));
}

export function timingSafeEqual(a, b) {
  const x = String(a ?? "");
  const y = String(b ?? "");
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function pbkdf2(password, salt, iterations = 100000) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256
  );
  return new Uint8Array(bits);
}

// ---------- passwords ----------

export async function hashPassword(password, iterations = 100000) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `pbkdf2$${iterations}$${bytesToB64(salt)}$${bytesToB64(hash)}`;
}

export async function verifyPassword(password, stored) {
  if (!stored) return false;
  // Only for a 21-byte randomly generated base64url password, never a chosen password.
  // The keyed verifier is suitable here because that credential has 168 bits of entropy;
  // ordinary human passwords continue to use the slower PBKDF2 format.
  if (stored.startsWith("random-v1$")) {
    if (!/^[A-Za-z0-9_-]{28}$/.test(password)) return false;
    const expected = stored.slice("random-v1$".length);
    if (!/^[0-9a-f]{64}$/.test(expected)) return false;
    const actual = await hmacHex(sessionSecret(), `admin-random-password:${password}`);
    return timingSafeEqual(actual, expected);
  }
  if (!stored.startsWith("pbkdf2$")) {
    // Bootstrap-only plaintext fallback (ADMIN_PASSWORD).
    return timingSafeEqual(password, stored);
  }
  const parts = stored.split("$");
  if (parts.length !== 4) return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000) return false;
  try {
    const salt = b64ToBytes(parts[2]);
    const expected = parts[3];
    const actual = bytesToB64(await pbkdf2(password, salt, iterations));
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function checkCredentials(username, password) {
  const userOk = timingSafeEqual(username, adminUsername());
  if (userOk) {
    const hash = env("ADMIN_PASSWORD_HASH");
    if (hash) return await verifyPassword(password, hash);
    const plain = env("ADMIN_PASSWORD");
    return plain.length > 0 && timingSafeEqual(password, plain);
  }
  try {
    const db = await getDB();
    const user = await db?.prepare("SELECT password_hash,active FROM admin_users WHERE username=?").bind(username).first();
    return !!user && user.active === 1 && await verifyPassword(password, user.password_hash);
  } catch { return false; }
}

// Generated credentials contain 168 bits of entropy; plaintext is never stored.
export async function generateAdminPassword() {
  const password = bytesToB64(crypto.getRandomValues(new Uint8Array(21))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return { password, hash: `random-v1$${await hmacHex(sessionSecret(), `admin-random-password:${password}`)}` };
}

// ---------- sessions ----------

export async function createSessionToken(username = adminUsername()) {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL,
    jti: crypto.randomUUID(),
  };
  if (username !== adminUsername()) {
    const db = await getDB();
    const user = await db?.prepare("SELECT id,active,session_version FROM admin_users WHERE username=?").bind(username).first();
    if (!user || user.active !== 1) throw new Error("ADMIN_INACTIVE");
    payload.uid = user.id;
    payload.version = user.session_version;
  }
  const body = b64urlEncode(JSON.stringify(payload));
  const sig = await hmacHex(sessionSecret(), `session:${body}`);
  return `${body}.${sig}`;
}

export async function verifySessionToken(token) {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i <= 0) return null;
  const body = token.slice(0, i);
  const sig = token.slice(i + 1);
  try {
    const expected = await hmacHex(sessionSecret(), `session:${body}`);
    if (!timingSafeEqual(sig, expected)) return null;
    const payload = JSON.parse(b64urlDecode(body));
    if (!payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.sub === adminUsername() && !payload.uid) return { ...payload, role: "owner" };
    if (typeof payload.uid !== "string" || !Number.isInteger(payload.version)) return null;
    const db = await getDB();
    const user = await db?.prepare("SELECT username,active,session_version FROM admin_users WHERE id=?").bind(payload.uid).first();
    if (!user || user.active !== 1 || user.username !== payload.sub || user.session_version !== payload.version) return null;
    return { ...payload, role: "admin" };
  } catch {
    return null;
  }
}

export async function csrfForToken(token) {
  if (!token) return "";
  return (await hmacHex(sessionSecret(), `csrf:${token}`)).slice(0, 43);
}

// ---------- cookies / requests ----------

function secureFlag() {
  const isProd = process.env.NODE_ENV === "production";
  return isProd && env("COOKIE_INSECURE") !== "1" ? "; Secure" : "";
}

export function sessionCookie(token, maxAge = SESSION_TTL) {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly${secureFlag()}; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export function clearCookie() {
  return `${COOKIE_NAME}=; HttpOnly${secureFlag()}; SameSite=Lax; Path=/; Max-Age=0`;
}

export function readCookieFromHeader(header, name = COOKIE_NAME) {
  const raw = header || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) {
      try {
        return decodeURIComponent(v.join("="));
      } catch {
        return v.join("=");
      }
    }
  }
  return null;
}

export function readCookie(req, name = COOKIE_NAME) {
  const header = req.headers?.get?.("cookie") || req.headers?.cookie || "";
  return readCookieFromHeader(header, name);
}

export async function getSession(req) {
  return verifySessionToken(readCookie(req));
}

export async function isAdmin(req) {
  return !!(await getSession(req));
}

export async function verifyCsrf(req, submitted) {
  const token = readCookie(req);
  if (!token) return false;
  try {
    const expected = await csrfForToken(token);
    return timingSafeEqual(submitted || "", expected);
  } catch {
    return false;
  }
}

export async function requireAdminApi(req) {
  const session = await getSession(req);
  return session || null;
}

export function getClientIp(req) {
  const cf = req.headers?.get?.("cf-connecting-ip");
  if (cf) return cf;
  const xff = req.headers?.get?.("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "unknown";
}

// ---------- login rate limiting ----------

const WINDOW = "15 minutes";
const IP_LIMIT = 10;
const USER_LIMIT = 5;

const memoryFailures = new Map(); // key -> [timestamps]

function memoryLimited(ip, username) {
  const now = Date.now();
  const cutoff = now - 15 * 60 * 1000;
  for (const key of [ip, `u:${username}`]) {
    const arr = (memoryFailures.get(key) || []).filter((t) => t > cutoff);
    memoryFailures.set(key, arr);
    if (key === ip && arr.length >= IP_LIMIT) return true;
    if (key === `u:${username}` && arr.length >= USER_LIMIT) return true;
  }
  return false;
}

function memoryRecord(ip, username, success) {
  if (success) return;
  const now = Date.now();
  for (const key of [ip, `u:${username}`]) {
    const arr = memoryFailures.get(key) || [];
    arr.push(now);
    memoryFailures.set(key, arr.slice(-50));
  }
}

export async function loginRateLimited(ip, username) {
  const db = await getDB().catch(() => null);
  if (!db) return memoryLimited(ip, username);
  try {
    const row = await db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN ip=? AND success=0 AND created_at>=datetime('now','-${WINDOW}') THEN 1 ELSE 0 END),0) AS ip_fail,
           COALESCE(SUM(CASE WHEN username=? AND success=0 AND created_at>=datetime('now','-${WINDOW}') THEN 1 ELSE 0 END),0) AS user_fail
         FROM login_attempts`
      )
      .bind(ip, username)
      .first();
    return (row?.ip_fail ?? 0) >= IP_LIMIT || (row?.user_fail ?? 0) >= USER_LIMIT;
  } catch {
    return memoryLimited(ip, username);
  }
}

export async function recordLoginAttempt(ip, username, success) {
  memoryRecord(ip, username, success);
  const db = await getDB().catch(() => null);
  if (!db) return;
  try {
    await db
      .prepare("INSERT INTO login_attempts (id,ip,username,success) VALUES (?,?,?,?)")
      .bind(crypto.randomUUID(), ip || "unknown", username || "", success ? 1 : 0)
      .run();
    // Best-effort cleanup; avoid unbounded growth.
    await db
      .prepare("DELETE FROM login_attempts WHERE created_at < datetime('now','-1 day')")
      .run();
  } catch {
    // Rate limiting must never break login.
  }
}
