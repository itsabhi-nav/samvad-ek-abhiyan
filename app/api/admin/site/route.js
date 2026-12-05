import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qFirst, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function fail(req, code, status = 400) {
  if (wantsJson(req)) return NextResponse.json({ error: code }, { status });
  return NextResponse.redirect(new URL(`/admin/site?error=${code}`, req.url), { status: 303 });
}

function str(form, name) {
  return String(form.get(name) ?? "").trim();
}

function cap(value, max, label) {
  if (value.length > max) throw new Error(`${label} is too long.`);
  return value;
}

function lines(value) {
  return String(value || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}

function httpUrl(value) {
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) return null;
  return value;
}

function email(value) {
  if (!value) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return null;
  return value;
}

export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) {
    return wantsJson(req)
      ? NextResponse.json({ error: "unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return fail(req, "validation", 400);
  if (!(await verifyCsrf(req, form.get("_csrf")))) return fail(req, "csrf", 403);

  let current = {};
  try {
    const row = await qFirst("SELECT value FROM site_settings WHERE key = 'site'");
    if (row?.value) current = JSON.parse(row.value) || {};
  } catch {
    return fail(req, "db", 500);
  }

  let next;
  try {
    const urlRaw = cap(str(form, "url"), 500, "Website address");
    const mailRaw = cap(str(form, "email"), 200, "Email");
    const socialRaw = {
      twitter: cap(str(form, "social.twitter"), 500, "X / Twitter link"),
      instagram: cap(str(form, "social.instagram"), 500, "Instagram link"),
      facebook: cap(str(form, "social.facebook"), 500, "Facebook link"),
    };
    const phone = cap(str(form, "phone"), 50, "Phone");
    const contactPerson = {
      hi: cap(str(form, "contactPerson.hi"), 200, "Contact person (Hindi)"),
      en: cap(str(form, "contactPerson.en"), 200, "Contact person (English)"),
    };
    const address = {
      hi: lines(cap(str(form, "address.hi"), 1000, "Address (Hindi)")),
      en: lines(cap(str(form, "address.en"), 1000, "Address (English)")),
    };
    const rni = cap(str(form, "rni"), 100, "RNI number");

    const url = httpUrl(urlRaw);
    const mail = email(mailRaw);
    const social = {
      twitter: httpUrl(socialRaw.twitter),
      instagram: httpUrl(socialRaw.instagram),
      facebook: httpUrl(socialRaw.facebook),
    };
    if (url === null || mail === null || Object.values(social).some((v) => v === null)) {
      return fail(req, "validation", 400);
    }

    next = {
      ...current,
      url: url || current.url || "",
      email: mail || current.email || "",
      phone,
      phoneRaw: phone.replace(/\D/g, ""),
      contactPerson,
      address,
      social: {
        twitter: social.twitter || "",
        instagram: social.instagram || "",
        facebook: social.facebook || "",
      },
      rni,
    };
  } catch {
    return fail(req, "validation", 400);
  }

  try {
    await qRun("INSERT INTO site_settings (key, value) VALUES ('site', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [JSON.stringify(next)]);
  } catch (e) {
    console.warn("[admin/site] save failed:", e?.message || e);
    return fail(req, "db", 500);
  }

  await logAudit({ admin: session.sub, action: "update", entity: "settings", entityId: "site" });

  if (wantsJson(req)) return NextResponse.json({ ok: true });
  return NextResponse.redirect(new URL("/admin/site?saved=1", req.url), { status: 303 });
}
