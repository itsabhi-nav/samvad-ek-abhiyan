import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDB } from "@/lib/cf";
import { sendEnquiryEmail } from "@/lib/notify";

const TYPES = new Set(["contact", "initiative", "advertise", "other"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function text(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

// One inbox for every enquiry: contact form, initiative form, advertise form...
export async function POST(req) {
  const data = await req.json().catch(() => ({}));
  if (data._hp) return NextResponse.json({ ok: true });

  const name = text(data.name, 200);
  const email = text(data.email, 200);
  const phone = text(data.phone, 50);
  const message = text(data.message || data.enquiry, 5000);
  const type = TYPES.has(data.type) ? data.type : "contact";
  const initiative = text(data.initiative || data.context, 300) || null;
  const lang = text(data.lang, 10) || null;
  const source = text(data.source, 120) || null;

  if (email && !EMAIL.test(email)) {
    return NextResponse.json({ ok: false, error: "invalid email" }, { status: 400 });
  }
  if (!name && !email && !phone) {
    return NextResponse.json({ ok: false, error: "contact details required" }, { status: 400 });
  }
  if (!message) {
    return NextResponse.json({ ok: false, error: "message required" }, { status: 400 });
  }

  const DB = await getDB();
  if (!DB) {
    // Frontend-first deploy: D1 not created yet. Don't break the form.
    // Set STRICT_FORMS=1 once D1 is live to reject instead of no-op.
    console.warn("[enquiry] DB not configured — enquiry not stored", { name, email, type });
    if (process.env.STRICT_FORMS === "1") {
      return NextResponse.json({ ok: false, error: "database not configured" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, stored: false });
  }

  try {
    const id = randomUUID();
    await DB.prepare(
      `INSERT INTO enquiries (id,type,name,email,phone,message,initiative,lang,source,read,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,0,datetime('now'))`
    )
      .bind(id, type, name || null, email || null, phone || null, message, initiative, lang, source)
      .run();

    const mail = await sendEnquiryEmail({
      id,
      type,
      name,
      email,
      phone,
      message,
      initiative,
      lang,
      source,
    });

    return NextResponse.json({ ok: true, id, mailed: !!mail.sent });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
