import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { getDB } from "@/lib/cf";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";
const CONTENT = { stories: "slug", initiatives: "slug", issues: "id", pathshaala_videos: "id" };

export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return NextResponse.json({ error: "csrf" }, { status: 403 });
  const entity = String(form.get("entity") || "");
  const id = String(form.get("id") || "");
  const requestId = String(form.get("request_id") || "");
  const column = CONTENT[entity];
  if (!column || !id || id.length > 200 || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const db = await getDB();
  if (!db) return NextResponse.json({ error: "database unavailable" }, { status: 503 });
  // Never reinterpret an old test request as a real broadcast.
  if (form.has("test_only")) return NextResponse.json({ error: "test mode removed" }, { status: 400 });
  const back = `/admin/${entity}`;
  const json = (req.headers.get("accept") || "").includes("application/json");
  try {
    const result = await db.prepare(`INSERT OR IGNORE INTO newsletter_jobs(entity, entity_id, title, slug, audience_segment)
      SELECT ?, ?, title, ${column}, ? FROM ${entity} WHERE id = ? AND status = 'published'
      AND EXISTS (SELECT 1 FROM site_settings WHERE key = 'newsletterEnabled' AND value = 'true')`)
      .bind(entity, `${id}:manual:${requestId}`, null, id).run();
    if (!result.meta?.changes) {
      const existing = await db.prepare("SELECT id FROM newsletter_jobs WHERE entity = ? AND entity_id = ?").bind(entity, `${id}:manual:${requestId}`).first();
      if (!existing) return json ? NextResponse.json({ error: "unavailable" }, { status: 409 }) : NextResponse.redirect(new URL(`${back}?broadcast=unavailable`, req.url), 303);
    } else {
      await logAudit({ admin: session.sub, action: "broadcast", entity, entityId: id, diff: { requestId } });
    }
    return json ? NextResponse.json({ ok: true }) : NextResponse.redirect(new URL(`${back}?broadcast=queued`, req.url), 303);
  } catch (error) {
    console.error("[newsletter] unable to queue broadcast", error?.message);
    return json ? NextResponse.json({ error: "queue_failed" }, { status: 503 }) : NextResponse.redirect(new URL(`${back}?broadcast=error`, req.url), 303);
  }
}
