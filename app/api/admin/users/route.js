import { NextResponse } from "next/server";
import { adminUsername, generateAdminPassword, requireAdminApi, verifyCsrf } from "@/lib/auth";
import { getDB } from "@/lib/cf";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";
export async function POST(req) {
  const session = await requireAdminApi(req);
  if (!session || session.role !== "owner") return NextResponse.json({ error: "Only the owner can manage admin accounts." }, { status: 403 });
  const form = await req.formData().catch(() => null);
  if (!form || !(await verifyCsrf(req, form.get("_csrf")))) return NextResponse.json({ error: "Session expired. Please refresh and try again." }, { status: 403 });
  const action = String(form.get("action") || "");
  const db = await getDB();
  if (!db) return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  try {
    if (action === "create") {
      const username = String(form.get("username") || "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username) || username === adminUsername().toLowerCase()) return NextResponse.json({ error: "Use 3–40 letters, numbers, dots, underscores or hyphens; choose a different username from the owner." }, { status: 400 });
      if (await db.prepare("SELECT id FROM admin_users WHERE username=? COLLATE NOCASE").bind(username).first()) return NextResponse.json({ error: "This username has already been used. Choose another." }, { status: 409 });
      const { password, hash } = await generateAdminPassword();
      const id = crypto.randomUUID();
      await db.prepare("INSERT INTO admin_users (id,username,password_hash) VALUES (?,?,?)").bind(id, username, hash).run();
      await logAudit({ admin: session.sub, action: "create", entity: "admin_users", entityId: username });
      return NextResponse.json({ ok: true, username, password }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!["disable", "enable", "reset", "delete"].includes(action)) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    const id = String(form.get("id") || "");
    const user = await db.prepare("SELECT id,username,active FROM admin_users WHERE id=? AND deleted=0").bind(id).first();
    if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    let password;
    if (action === "reset") {
      const generated = await generateAdminPassword(); password = generated.password;
      await db.prepare("UPDATE admin_users SET password_hash=?,session_version=session_version+1 WHERE id=? AND deleted=0").bind(generated.hash, id).run();
    } else {
      await db.prepare("UPDATE admin_users SET active=?,deleted=?,session_version=session_version+1 WHERE id=? AND deleted=0").bind(action === "enable" ? 1 : 0, action === "delete" ? 1 : 0, id).run();
    }
    await logAudit({ admin: session.sub, action, entity: "admin_users", entityId: user.username });
    return NextResponse.json({ ok: true, username: user.username, ...(password ? { password } : {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin users]", error?.message);
    return NextResponse.json({ error: "Could not update the account. Please try again." }, { status: 503 });
  }
}
