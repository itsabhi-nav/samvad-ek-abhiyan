import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qAll, qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function reply(req, code, status) {
  if ((req.headers.get("accept") || "").includes("application/json")) return NextResponse.json(code ? { error: code } : { ok: true }, { status });
  return NextResponse.redirect(new URL(`/admin/home-stories?${code ? `error=${code}` : "saved=1"}`, req.url), { status: 303 });
}

export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) return reply(req, "unauthorized", 401);
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return reply(req, "csrf", 403);
  const ids = form.getAll("story").map((item) => String(item));
  if (ids.length > 5) return reply(req, "limit", 400);
  if (new Set(ids).size !== ids.length || ids.some((id) => !id || id.length > 200)) return reply(req, "invalid", 400);

  try {
    if (ids.length) {
      const placeholders = ids.map(() => "?").join(",");
      const rows = await qAll(`SELECT id FROM stories WHERE status='published' AND id IN (${placeholders})`, ids);
      if (rows.length !== ids.length) return reply(req, "invalid", 400);
      // One statement makes the 5-story limit atomic even if two saves overlap.
      await qRun(`UPDATE stories SET featured = CASE WHEN status='published' AND id IN (${placeholders}) THEN 1 ELSE 0 END`, ids);
    } else {
      await qRun("UPDATE stories SET featured = 0 WHERE featured != 0");
    }
  } catch (error) {
    console.warn("[admin/home-stories] save failed:", error?.message || error);
    return reply(req, "db", 503);
  }
  await logAudit({ admin: session.sub, action: "update", entity: "settings", entityId: "homepage-stories", diff: { count: ids.length } });
  return reply(req, "", 200);
}
