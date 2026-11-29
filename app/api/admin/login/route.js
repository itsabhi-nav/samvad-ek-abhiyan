import { NextResponse } from "next/server";
import { checkCredentials, createSessionToken, sessionCookie } from "@/lib/auth";

export async function POST(req) {
  const form = await req.formData().catch(() => null);
  const username = (form?.get("username") ?? "").toString();
  const password = (form?.get("password") ?? "").toString();

  if (!(await checkCredentials(username, password))) {
    return NextResponse.redirect(new URL("/admin/login?error=1", req.url), { status: 303 });
  }
  const token = await createSessionToken();
  const res = NextResponse.redirect(new URL("/admin", req.url), { status: 303 });
  res.headers.append("Set-Cookie", sessionCookie(token));
  return res;
}
