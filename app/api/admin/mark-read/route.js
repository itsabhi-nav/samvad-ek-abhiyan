import { NextResponse } from "next/server";
import { requireAdminApi, verifyCsrf } from "@/lib/auth";
import { qRun } from "@/lib/db";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session) {
    return NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
  }

  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) {
    return NextResponse.json({ error: "invalid csrf" }, { status: 403 });
  }

  const id = String(form.get("_id") || "").trim();
  if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });

  try {
    await qRun("UPDATE enquiries SET read = 1 WHERE id = ?", [id]);
  } catch {
    return NextResponse.redirect(new URL("/admin/enquiries?error=db", req.url), { status: 303 });
  }

  await logAudit({ admin: session.sub, action: "mark-read", entity: "enquiries", entityId: id });
  return NextResponse.redirect(new URL("/admin/enquiries?read=1", req.url), { status: 303 });
}
