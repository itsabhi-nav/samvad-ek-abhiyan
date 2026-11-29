import { NextResponse } from "next/server";
import { clearCookie } from "@/lib/auth";

export async function POST(req) {
  const res = NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  res.headers.append("Set-Cookie", clearCookie());
  return res;
}
