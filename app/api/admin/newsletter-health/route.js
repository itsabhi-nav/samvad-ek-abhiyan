import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { cfEnv } from "@/lib/cf";

export const dynamic = "force-dynamic";

// No credentials or subscriber details are returned to the browser.
export async function GET(req) {
  if (!(await requireAdminApi(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const env = await cfEnv();
  if (!env.RESEND_API_KEY || !env.RESEND_SEGMENT_ID || !env.DB) {
    return NextResponse.json({ ok: false, error: "not-configured" }, { status: 503 });
  }
  try {
    const res = await fetch(`https://api.resend.com/segments/${encodeURIComponent(env.RESEND_SEGMENT_ID)}`, {
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}` },
    });
    const counts = await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN synced = 0 THEN 1 ELSE 0 END) AS pending FROM newsletter_contacts").first();
    return NextResponse.json({ ok: res.ok, providerStatus: res.status, contacts: counts }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "connection-failed" }, { status: 503 });
  }
}
