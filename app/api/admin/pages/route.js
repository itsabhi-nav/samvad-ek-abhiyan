import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qFirst, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { cleanupMediaUrls } from "@/lib/media-cleanup";

export const dynamic = "force-dynamic";

const MAX_JSON = 400000;
const MAX_STRING = 20000;
const MAX_ITEMS = 300;

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function fail(req, code, status = 400) {
  if (wantsJson(req)) return NextResponse.json({ error: code }, { status });
  return NextResponse.redirect(new URL(`/admin/pages?error=${code}`, req.url), { status: 303 });
}

function walk(value, depth = 0) {
  if (depth > 10) throw new Error("too deep");
  if (typeof value === "string") {
    if (value.length > MAX_STRING) throw new Error("text too long");
    return;
  }
  if (typeof value === "number" || typeof value === "boolean" || value == null) return;
  if (Array.isArray(value)) {
    if (value.length > MAX_ITEMS) throw new Error("too many items");
    for (const item of value) walk(item, depth + 1);
    return;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value);
    if (keys.length > MAX_ITEMS) throw new Error("too many fields");
    for (const key of keys) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        throw new Error("bad key");
      }
      walk(value[key], depth + 1);
    }
    return;
  }
  throw new Error("bad value");
}

function parseJson(raw, label) {
  const text = String(raw ?? "").trim();
  if (!text) throw new Error(`${label} is empty`);
  if (text.length > MAX_JSON) throw new Error(`${label} is too large`);
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error(`${label} could not be read`);
  }
  walk(value);
  return value;
}

function validateContent(raw, label) {
  const value = parseJson(raw, label);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value;
}

function validateYears(raw) {
  const value = parseJson(raw, "Archive years");
  if (!Array.isArray(value)) throw new Error("Archive years must be a list");
  if (value.length > 100) throw new Error("Too many years");
  const years = value.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1900 && n <= 2200);
  return [...new Set(years)].sort((a, b) => b - a);
}

function validateIssuePreviews(raw) {
  const value = parseJson(raw, "Inside-page previews");
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Inside-page previews must be an object");
  }
  const out = {};
  for (const [key, rows] of Object.entries(value)) {
    if (!/^[a-z0-9-]{1,60}$/i.test(key)) continue;
    if (!Array.isArray(rows)) continue;
    out[key] = rows
      .map((row) => ({ n: Number(row?.n), page: Number(row?.page) }))
      .filter((row) => Number.isInteger(row.n) && row.n > 0 && Number.isInteger(row.page) && row.page > 0)
      .slice(0, 100);
  }
  return out;
}

function validateIssueMeta(raw) {
  const value = parseJson(raw, "Older issue quarters");
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Older issue quarters must be an object");
  }
  const out = {};
  for (const [key, meta] of Object.entries(value)) {
    if (!/^[a-z0-9-]{1,60}$/i.test(key)) continue;
    const year = Number(meta?.year);
    const q = Number(meta?.q);
    if (Number.isInteger(year) && q >= 1 && q <= 4) out[key] = { year, q };
  }
  return out;
}

const VALIDATORS = {
  "content.hi": (raw) => validateContent(raw, "Hindi website text"),
  "content.en": (raw) => validateContent(raw, "English website text"),
  archiveYears: validateYears,
  issuePreviews: validateIssuePreviews,
  issueMeta: validateIssueMeta,
};

// Collect uploaded-media URLs from a saved JSON value.
function mediaUrls(value) {
  const found = [];
  const walk = (v) => {
    if (typeof v === "string") {
      if (v.includes("/api/media/") || /^https?:\/\/.+\.(jpe?g|png|webp|gif|avif|pdf)(\?|$)/i.test(v)) {
        found.push(v);
      }
      return;
    }
    if (Array.isArray(v)) {
      for (const item of v) walk(item);
      return;
    }
    if (v && typeof v === "object") {
      for (const item of Object.values(v)) walk(item);
    }
  };
  walk(value);
  return found;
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

  const updates = [];
  const before = new Map();
  try {
    for (const [key, validate] of Object.entries(VALIDATORS)) {
      if (!form.has(key)) continue;
      const value = validate(form.get(key));
      const old = await qFirst("SELECT value FROM site_settings WHERE key = ?", [key]).catch(() => null);
      before.set(key, old?.value || "");
      updates.push({ key, value: JSON.stringify(value) });
    }
  } catch (e) {
    console.warn("[admin/pages] validation failed:", e?.message || e);
    return fail(req, "validation", 400);
  }

  if (!updates.length) return fail(req, "validation", 400);

  try {
    for (const item of updates) {
      await qRun(
        "INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [item.key, item.value]
      );
    }
  } catch (e) {
    console.warn("[admin/pages] save failed:", e?.message || e);
    return fail(req, "db", 500);
  }

  // Remove uploaded files that were deleted or replaced in the edited text.
  try {
    for (const item of updates) {
      const oldRaw = before.get(item.key);
      if (!oldRaw) continue;
      let oldValue;
      try {
        oldValue = JSON.parse(oldRaw);
      } catch {
        continue;
      }
      const oldUrls = mediaUrls(oldValue);
      const newUrls = new Set(mediaUrls(JSON.parse(item.value)));
      const removed = oldUrls.filter((url) => !newUrls.has(url));
      if (removed.length) await cleanupMediaUrls(removed);
    }
  } catch (e) {
    console.warn("[admin/pages] media cleanup failed:", e?.message || e);
  }

  await logAudit({
    admin: session.sub,
    action: "update",
    entity: "settings",
    entityId: "website-text",
    diff: { keys: updates.map((u) => u.key) },
  });

  if (wantsJson(req)) return NextResponse.json({ ok: true, keys: updates.map((u) => u.key) });
  return NextResponse.redirect(new URL("/admin/pages?saved=1", req.url), { status: 303 });
}
