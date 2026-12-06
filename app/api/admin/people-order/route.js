import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { getDB } from "@/lib/cf";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";
function reply(req, page, ok) {
  const params = new URLSearchParams({ [ok ? "ordered" : "error"]: ok ? "1" : "order" });
  if (page > 1) params.set("page", String(page));
  return NextResponse.redirect(new URL(`/admin/people?${params}`, req.url), 303);
}
export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return NextResponse.json({ error: "csrf" }, { status: 403 });
  const id = String(form.get("id") || "");
  const direction = String(form.get("direction") || "");
  const requestedPage = Number(form.get("page"));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 10000 ? requestedPage : 1;
  if (!id || id.length > 200 || !["up", "down"].includes(direction)) return reply(req, page, false);
  try {
    const db = await getDB();
    if (!db) throw new Error("database unavailable");
    const delta = direction === "up" ? -1 : 1;
    // Rank and swap in a single atomic statement, including tied or sparse ord values.
    const result = await db.prepare(`WITH ordered AS MATERIALIZED (
      SELECT id, ROW_NUMBER() OVER (ORDER BY ord ASC, id ASC) AS rank FROM people
    ), target AS MATERIALIZED (SELECT rank FROM ordered WHERE id = ?)
    UPDATE people SET ord = (SELECT CASE
      WHEN ordered.rank = target.rank THEN ordered.rank + ?
      WHEN ordered.rank = target.rank + ? THEN target.rank
      ELSE ordered.rank END FROM ordered, target WHERE ordered.id = people.id)
    WHERE EXISTS (SELECT 1 FROM target, ordered AS neighbour WHERE neighbour.rank = target.rank + ?)`)
      .bind(id, delta, delta, delta).run();
    if (!result.meta?.changes) return reply(req, page, false);
    await logAudit({ admin: session.sub, action: "reorder", entity: "people", entityId: id, diff: { direction } });
    return reply(req, page, true);
  } catch (error) {
    console.warn("[admin/people-order]", error?.message);
    return reply(req, page, false);
  }
}
