import { NextResponse } from "next/server";
import { getEntity, parseEntityForm, ValidationError } from "@/lib/admin-entities";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function wantsJson(req) {
  return (req.headers.get("accept") || "").includes("application/json");
}

function fail(req, entity, code, status = 400) {
  if (wantsJson(req)) return NextResponse.json({ error: code }, { status });
  return NextResponse.redirect(new URL(`/admin/${entity}?error=${code}`, req.url), { status: 303 });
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
  if (cfg.readOnly) return fail(req, entity, "readonly", 403);

  const form = await req.formData().catch(() => null);
  if (!form) return fail(req, entity, "validation", 400);

  if (!(await verifyCsrf(req, form.get("_csrf")))) {
    return fail(req, entity, "readonly", 403);
  }

  let parsed;
  try {
    parsed = parseEntityForm(cfg, form);
  } catch (e) {
    if (e instanceof ValidationError) return fail(req, entity, "validation", 400);
    return fail(req, entity, "validation", 400);
  }

  const { id, data, isNew } = parsed;

  const cols = [];
  const vals = [];
  for (const f of cfg.fields || []) {
    if (f.name === cfg.pk) continue;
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
