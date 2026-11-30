import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export async function POST(req) {
  const data = await req.json().catch(() => ({}));
  if (data._hp) return NextResponse.json({ ok: true });

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();
  const phone = String(data.phone || "").trim();
  const message = String(data.message || data.enquiry || "").trim();
  const type = data.type === "initiative" ? "initiative" : "contact";

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext();
    const DB = env?.DB ?? null;
    if (!DB) {
      // Frontend-first deploy: D1 not created yet. Don't break the form.
      // Set STRICT_FORMS=1 once D1 is live to reject instead of no-op.
      console.warn("[contact] DB not configured — enquiry not stored", { name, email, type });
      if (process.env.STRICT_FORMS === "1") {
        return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
      }
      return NextResponse.json({ ok: true, stored: false });
    }
    await DB.prepare(
      `INSERT INTO enquiries (id,type,name,email,phone,message,initiative,lang,source,read,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,0,datetime('now'))`
    ).bind(
      randomUUID(), type, name || null, email || null, phone || null, message || null,
      data.initiative || null, data.lang || null, data.source || null
    ).run();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
