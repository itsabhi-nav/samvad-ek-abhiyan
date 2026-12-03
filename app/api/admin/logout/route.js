import { NextResponse } from "next/server";
import { getSession, verifyCsrf, clearCookie } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await getSession(req);
  if (session) {
    const form = await req.formData().catch(() => null);
    const submitted = form?.get("_csrf") || req.headers.get("x-csrf-token");
    if (!(await verifyCsrf(req, submitted))) {
      return NextResponse.json({ error: "invalid csrf" }, { status: 403 });
    }
  }

  const res = NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  res.headers.append("Set-Cookie", clearCookie());
  res.headers.set("Cache-Control", "no-store");
  return res;
}
