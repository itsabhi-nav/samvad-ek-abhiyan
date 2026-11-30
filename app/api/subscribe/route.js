import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

async function db(env) { return env?.DB ?? null; }

export async function POST(req) {
  const data = await req.json().catch(() => ({}));
  // honeypot spam check
  if (data._hp) return NextResponse.json({ ok: true });

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  const phone = String(data.phone || "").trim();
  const address = String(data.address || "").trim();
  const consent = data.consent === true || data.consent === "true" || data.consent === 1;

  if (!name || !email || !phone || !address || !consent) {
    return NextResponse.json({ ok: false, error: "name, email, phone, address and consent are required" }, { status: 400 });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid email" }, { status: 400 });
  }

  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext();
    const DB = await db(env);
    if (!DB) {
      // Frontend-first deploy: D1 not created yet. Don't break the form.
      // Set STRICT_FORMS=1 once D1 is live to reject instead of no-op.
      console.warn("[subscribe] DB not configured — submission not stored", { email, name, lang: data.lang });
      if (process.env.STRICT_FORMS === "1") {
        return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
      }
      return NextResponse.json({ ok: true, stored: false });
    }
    await DB.prepare(
      `INSERT INTO subscribers (id,name,email,phone,address,consent,lang,source,created_at)
       VALUES (?,?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(email) DO UPDATE SET name=excluded.name,phone=excluded.phone,address=excluded.address,consent=excluded.consent,lang=excluded.lang`
    ).bind(randomUUID(), name, email, phone, address, 1, data.lang || null, data.source || null).run();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
