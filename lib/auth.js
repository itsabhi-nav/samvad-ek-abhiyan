// Minimal single-admin auth. Credential from env (never NEXT_PUBLIC_*).
//   ADMIN_USERNAME (default 'admin'), ADMIN_PASSWORD, SESSION_SECRET
// Signed httpOnly cookie 'admin_session'. No third-party, no DB required.
const COOKIE = "admin_session";

function env(name, fallback = "") {
  return (globalThis.process?.env?.[name] ?? fallback).toString();
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkCredentials(username, password) {
  const okUser = timingSafeEqual(username, env("ADMIN_USERNAME", "admin"));
  const okPass = timingSafeEqual(password, env("ADMIN_PASSWORD"));
  return okUser && okPass && env("ADMIN_PASSWORD").length > 0;
}

export async function createSessionToken() {
  const secret = env("SESSION_SECRET", env("ADMIN_PASSWORD"));
  const payload = `admin:${Date.now()}`;
  return `${payload}.${await hmac(secret, payload)}`;
}

export async function verifySessionToken(token) {
  if (!token) return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  const sig = token.slice(i + 1);
  const secret = env("SESSION_SECRET", env("ADMIN_PASSWORD"));
  return timingSafeEqual(sig, await hmac(secret, payload));
}

export function sessionCookie(token, maxAge = 60 * 60 * 24 * 7) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}
export function clearCookie() { return `${COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`; }
export const COOKIE_NAME = COOKIE;

export function readCookie(req, name = COOKIE) {
  const header = req.headers?.get?.("cookie") || req.headers?.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export async function isAdmin(req) { return verifySessionToken(readCookie(req)); }
