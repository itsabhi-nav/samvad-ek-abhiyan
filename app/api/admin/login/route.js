import { NextResponse } from "next/server";
import {
  adminConfigured,
  checkCredentials,
  createSessionToken,
  sessionCookie,
  loginRateLimited,
  recordLoginAttempt,
  getClientIp,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function redirect(req, path) {
  const res = NextResponse.redirect(new URL(path, req.url), { status: 303 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

function safeNext(value) {
  const s = String(value || "");
  if (!s.startsWith("/admin") || s.includes("\\")) return "/admin";
  try {
    const url = new URL(s, "https://admin.invalid");
    return url.origin === "https://admin.invalid" && (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))
      ? `${url.pathname}${url.search}${url.hash}` : "/admin";
  } catch { return "/admin"; }
}

export async function POST(req) {
  if (!adminConfigured()) {
    return wantsJson(req)
      ? NextResponse.json({ error: "admin not configured" }, { status: 503 })
      : redirect(req, "/admin/login?error=config");
  }

  const form = await req.formData().catch(() => null);
  const username = String(form?.get("username") ?? "").trim();
  const password = String(form?.get("password") ?? "");
  const next = safeNext(form?.get("next"));
  const ip = getClientIp(req);

  if (await loginRateLimited(ip, username)) {
    return wantsJson(req)
      ? NextResponse.json({ error: "too many attempts" }, { status: 429 })
      : redirect(req, "/admin/login?error=rate");
  }

  const ok = await checkCredentials(username, password);
  await recordLoginAttempt(ip, username, ok);

  if (!ok) {
    return wantsJson(req)
      ? NextResponse.json({ error: "invalid credentials" }, { status: 401 })
      : redirect(req, "/admin/login?error=1");
  }

  const token = await createSessionToken(username);
  const res = wantsJson(req)
    ? NextResponse.json({ ok: true })
    : NextResponse.redirect(new URL(next, req.url), { status: 303 });
  res.headers.append("Set-Cookie", sessionCookie(token));
  res.headers.set("Cache-Control", "no-store");
  return res;
}
