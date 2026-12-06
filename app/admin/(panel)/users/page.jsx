import { redirect } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import { getDB } from "@/lib/cf";
import AdminUsers from "@/components/admin/AdminUsers";

export const dynamic = "force-dynamic";
export default async function UsersPage() {
  const { session, csrf } = await requirePageAdmin();
  if (session.role !== "owner") redirect("/admin");
  let users = [], error = false;
  try {
    const db = await getDB();
    if (!db) throw new Error("Database unavailable");
    users = (await db.prepare("SELECT id,username,active,created_at FROM admin_users WHERE deleted=0 ORDER BY created_at DESC").all()).results || [];
  } catch { error = true; }
  return <AdminUsers users={users} csrf={csrf} error={error} />;
}
