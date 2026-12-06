import { requirePageAdmin } from "@/lib/admin-guard";
import { entityList } from "@/lib/admin-entities";
import AdminNav from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }) {
  const { session, csrf } = await requirePageAdmin();
  const entities = entityList().map(({ key, label, readOnly }) => ({ key, label, readOnly }));

  return (
    <div className="admin-shell">
      <AdminNav entities={entities} csrf={csrf} username={session.sub} isOwner={session.role === "owner"} />
      <div className="admin-main">{children}</div>
    </div>
  );
}
