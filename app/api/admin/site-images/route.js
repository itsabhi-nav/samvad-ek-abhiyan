import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qAll, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";
import { SITE_IMAGES } from "@/lib/site-images";

export const dynamic = "force-dynamic";
function reply(req, code, status) {
  if ((req.headers.get("accept") || "").includes("application/json")) return NextResponse.json(code ? { error: code } : { ok: true }, { status });
  return NextResponse.redirect(new URL(`/admin/site-images?${code ? `error=${code}` : "saved=1"}`, req.url), { status: 303 });
}
export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) return reply(req, "unauthorized", 401);
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return reply(req, "csrf", 403);
  const overrides = {};
  for (const path of SITE_IMAGES) {
    if (!form.has(`image:${path}`)) return reply(req, "invalid", 400);
    const value = String(form.get(`image:${path}`) || "").trim();
    if (!value || value === path) continue;
    if (!/^\/api\/media\/uploads\/[a-zA-Z0-9/._-]+$/.test(value)) return reply(req, "invalid", 400);
    overrides[path] = value;
  }
  try {
    const urls = [...new Set(Object.values(overrides))];
    if (urls.length) {
      const rows = await qAll(`SELECT url FROM media WHERE kind='image' AND url IN (${urls.map(() => "?").join(",")})`, urls);
      if (rows.length !== urls.length) return reply(req, "invalid", 400);
    }
    await qRun("INSERT INTO site_settings (key,value) VALUES ('siteImageOverrides',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [JSON.stringify(overrides)]);
  } catch (error) { console.warn("[admin/site-images] save failed:", error?.message || error); return reply(req, "db", 503); }
  await logAudit({ admin: session.sub, action: "update", entity: "settings", entityId: "site-images", diff: { count: Object.keys(overrides).length } });
  return reply(req, "", 200);
}
