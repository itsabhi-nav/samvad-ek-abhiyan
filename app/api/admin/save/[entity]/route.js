import { NextResponse } from "next/server";
import { getEntity, parseEntityForm, slugify, ValidationError } from "@/lib/admin-entities";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qFirst, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { cleanupMediaUrls, mediaUrlsFromRow } from "@/lib/media-cleanup";
import { initiativeDocument } from "@/lib/initiative-document";

export const dynamic = "force-dynamic";

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function fail(req, entity, code, status = 400) {
  if (wantsJson(req)) return NextResponse.json({ error: code }, { status });
  return NextResponse.redirect(new URL(`/admin/${entity}?error=${code}`, req.url), { status: 303 });
}

function bilingualText(value) {
  if (!value) return "";
  try {
    const o = JSON.parse(value);
    return o?.en || o?.hi || "";
  } catch {
    return String(value);
  }
}

function sourceText(data) {
  return bilingualText(data.title) || bilingualText(data.name) || "";
}

async function uniqueValue(cfg, base) {
  const clean = String(base || "").slice(0, 80) || `item-${crypto.randomUUID().slice(0, 6)}`;
  let candidate = clean;
  let n = 1;
  // Identifiers are bounded and come from cfg; values are always bound.
  while (await qFirst(`SELECT 1 AS x FROM ${cfg.table} WHERE ${cfg.pk} = ?`, [candidate])) {
    n += 1;
    candidate = `${clean}-${n}`;
  }
  return candidate;
}

function computeReadMins(body) {
  if (!body) return 1;
  try {
    const o = JSON.parse(body);
    const text = [...(o.hi || []), ...(o.en || [])].join(" ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  } catch {
    return 1;
  }
}

async function applyCreateDefaults(cfg, data, form) {
  const byName = new Map((cfg.fields || []).map((f) => [f.name, f]));

  if (byName.has("date") && !data.date) {
    data.date = new Date().toISOString().slice(0, 10);
  }

  if (byName.has("ord")) {
    const r = await qFirst(`SELECT COALESCE(MIN(ord), 0) - 1 AS n FROM ${cfg.table}`);
    data.ord = Number(r?.n ?? -1);
  }

  if (byName.has("position") && !data.position) {
    data.position = "50% 50%";
  }

  if (byName.has("read_mins")) {
    data.read_mins = computeReadMins(data.body);
  }

  if (cfg.idFrom) {
    data[cfg.idFrom] = await uniqueValue(cfg, slugify(sourceText(data)));
    return data[cfg.idFrom];
  }

  if (cfg.pk === "id" && byName.has("id")) {
    const idField = byName.get("id");
    if (idField.auto === "issue") {
      const year = Number(data.year) || new Date().getFullYear();
      const quarter = String(form.get("_quarter") || "1").replace(/[^1-4]/g, "") || "1";
      data.id = await uniqueValue(cfg, `${year}-q${quarter}`);
    } else {
      data.id = await uniqueValue(cfg, slugify(sourceText(data)));
    }
    return data.id;
  }

  return "";
}

export async function POST(req, { params }) {
  const { entity } = await params;

  const session = await requireAdminApi(req);
  if (!session) {
    return wantsJson(req)
      ? NextResponse.json({ error: "unauthorized" }, { status: 401 })
      : NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  }

  const cfg = getEntity(entity);
  if (!cfg) return fail(req, entity, "notfound", 404);
  if (cfg.hidden) return fail(req, entity, "notfound", 404);
  if (cfg.readOnly) return fail(req, entity, "readonly", 403);

  const form = await req.formData().catch(() => null);
  if (!form) return fail(req, entity, "validation", 400);

  if (!(await verifyCsrf(req, form.get("_csrf")))) {
    return fail(req, entity, "csrf", 403);
  }

  let parsed;
  try {
    parsed = parseEntityForm(cfg, form);
  } catch (e) {
    if (e instanceof ValidationError) return fail(req, entity, "validation", 400);
    return fail(req, entity, "validation", 400);
  }

  let { id, data, isNew } = parsed;

  if (isNew) {
    try {
      const generated = await applyCreateDefaults(cfg, data, form);
      if (generated) id = generated;
    } catch (e) {
      console.warn("[admin/save] auto defaults failed:", entity, e?.message || e);
      return fail(req, entity, "db", 500);
    }
  }

  let oldRow = null;
  if (!isNew) {
    try {
      oldRow = await qFirst(`SELECT * FROM ${cfg.table} WHERE ${cfg.pk} = ?`, [id]);
    } catch {
      oldRow = null;
    }
  }

  // Keep legacy language-specific PDFs intact when the editor leaves the file unchanged.
  if (entity === "initiatives" && oldRow?.document && data.document === initiativeDocument(oldRow.document)?.href) {
    data.document = oldRow.document;
  }

  const cols = [];
  const vals = [];
  for (const f of cfg.fields || []) {
    if (f.name === cfg.pk) continue;
    if (f.uiOnly) continue;
    if (f.createOnly && !isNew) continue;
    if (!Object.prototype.hasOwnProperty.call(data, f.name)) continue;
    cols.push(f.name);
    vals.push(data[f.name]);
  }

  try {
    if (isNew) {
      const allCols = [cfg.pk, ...cols];
      const allVals = [id, ...vals];
      await qRun(
        `INSERT INTO ${cfg.table} (${allCols.join(", ")}) VALUES (${allCols.map(() => "?").join(", ")})`,
        allVals
      );
    } else {
      const setParts = cols.map((c) => `${c} = ?`);
      if (cfg.timestamps) setParts.push("updated_at = datetime('now')");
      if (!setParts.length) {
        return fail(req, entity, "validation", 400);
      }
      await qRun(`UPDATE ${cfg.table} SET ${setParts.join(", ")} WHERE ${cfg.pk} = ?`, [
        ...vals,
        id,
      ]);
    }
  } catch (e) {
    const message = String(e?.message || e);
    if (message.includes("D1_NOT_CONFIGURED")) return fail(req, entity, "db", 503);
    if (/UNIQUE constraint failed/i.test(message)) return fail(req, entity, "duplicate", 400);
    console.warn("[admin/save] failed:", entity, message);
    return fail(req, entity, "db", 500);
  }

  // If a photo/file was replaced, remove the old one when nothing else uses it.
  if (!isNew && oldRow) {
    try {
      const before = mediaUrlsFromRow(cfg, oldRow);
      const after = mediaUrlsFromRow(cfg, { ...oldRow, ...data });
      const removed = before.filter((u) => !after.includes(u));
      if (removed.length) await cleanupMediaUrls(removed);
    } catch (e) {
      console.warn("[admin/save] media cleanup failed:", e?.message || e);
    }
  }

  await logAudit({
    admin: session.sub,
    action: isNew ? "create" : "update",
    entity,
    entityId: id,
    diff: { fields: cols },
  });

  if (wantsJson(req)) return NextResponse.json({ ok: true, id, created: isNew });
  return NextResponse.redirect(new URL(`/admin/${entity}?saved=1`, req.url), { status: 303 });
}
