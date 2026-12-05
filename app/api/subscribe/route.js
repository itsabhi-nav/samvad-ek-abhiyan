import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDB } from "@/lib/cf";

export async function POST(req) {
  const data = await req.json().catch(() => ({}));
  // honeypot spam check
  if (data._hp) return NextResponse.json({ ok: true });

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  const phone = String(data.phone || "").trim();
  const address = String(data.address || "").trim();
  const consent = data.consent === true || data.consent === "true" || data.consent === 1;

  if (!name || !email || !phone || !address || !consent || name.length > 200 || email.length > 200 || phone.length > 50 || address.length > 2000) {
    return NextResponse.json({ ok: false, error: "name, email, phone, address and consent are required" }, { status: 400 });
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid email" }, { status: 400 });
  }

  try {
    const DB = await getDB();
    if (!DB) {
      console.warn("[subscribe] DB not configured — submission not stored");
      return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
    }
    await DB.prepare(
      `INSERT INTO subscribers (id,name,email,phone,address,consent,lang,source,created_at)
       VALUES (?,?,?,?,?,?,?,?,datetime('now'))
       ON CONFLICT(email) DO UPDATE SET name=excluded.name,phone=excluded.phone,address=excluded.address,consent=excluded.consent,lang=excluded.lang`
    ).bind(randomUUID(), name, email, phone, address, 1, String(data.lang || "").slice(0, 10) || null, String(data.source || "").slice(0, 120) || null).run();
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[subscribe] database write failed", e?.message || e);
    return NextResponse.json({ ok: false, error: "could not save subscription" }, { status: 503 });
  }
}
