import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qAll, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";
function reply(req, code, status) {
  if ((req.headers.get("accept") || "").includes("application/json")) return NextResponse.json(code ? { error: code } : { ok: true }, { status });
  return NextResponse.redirect(new URL(`/admin/home-topics?${code ? `error=${code}` : "saved=1"}`, req.url), { status: 303 });
}
export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) return reply(req, "unauthorized", 401);
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return reply(req, "csrf", 403);
  const ids = form.getAll("topic").map(String);
  if (ids.length > 6) return reply(req, "limit", 400);
  if (new Set(ids).size !== ids.length || ids.some((id) => !id || id.length > 200)) return reply(req, "invalid", 400);
  try {
    if (ids.length) {
      const placeholders = ids.map(() => "?").join(",");
      const rows = await qAll(`SELECT id FROM story_categories WHERE status='published' AND id IN (${placeholders})`, ids);
      if (rows.length !== ids.length) return reply(req, "invalid", 400);
    }
    await qRun("INSERT INTO site_settings (key,value) VALUES ('homepageTopics',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [JSON.stringify({ version: 2, ids })]);
  } catch (error) {
    console.warn("[admin/home-topics] save failed:", error?.message || error);
    return reply(req, "db", 503);
  }
  await logAudit({ admin: session.sub, action: "update", entity: "settings", entityId: "homepage-topics", diff: { count: ids.length, order: ids } });
  return reply(req, "", 200);
}
