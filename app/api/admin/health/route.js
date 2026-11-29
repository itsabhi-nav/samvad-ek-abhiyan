// Protected health check: confirms admin auth + D1 binding work.
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";

export async function GET(req) {
  if (!(await isAdmin(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  let db = "unknown";
  try {
    // @ts-ignore - Cloudflare context; see README.admin.md
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext();
    const res = await env.DB.prepare("SELECT 1 as ok").first();
    db = res?.ok === 1 ? "ok" : "no-result";
  } catch (e) {
    db = `error: ${e?.message || e}`;
  }
  return NextResponse.json({ ok: true, admin: true, db });
}
