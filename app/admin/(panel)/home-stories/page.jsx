import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { qAll } from "@/lib/db";
import HomeStoriesPicker from "@/components/admin/HomeStoriesPicker";

export const dynamic = "force-dynamic";

export default async function HomeStories({ searchParams }) {
  const { csrf } = await requirePageAdmin();
  const params = await searchParams;
  let stories = [];
  let unavailable = false;
  try {
    const rows = await qAll("SELECT id, title, image, date, featured FROM stories WHERE status = 'published' ORDER BY featured DESC, ord ASC, date DESC");
    stories = rows.map((row) => {
      let title = {};
      try { title = JSON.parse(row.title || "{}"); } catch { /* Leave a readable fallback. */ }
      return { id: row.id, title: title.en || title.hi || "Untitled story", hindiTitle: title.hi || "", image: row.image, date: row.date, featured: !!row.featured };
    });
  } catch { unavailable = true; }
  const messages = { limit: "Choose up to 5 stories.", invalid: "A selected story is no longer published. Refresh and try again.", db: "Could not save. Please try again.", csrf: "Security check failed. Refresh and try again." };

  return (
    <>
      <div className="admin-head"><div><h1>Homepage stories</h1><p>Choose what appears in “Latest from Samvad”.</p></div><Link className="admin-btn" href="/admin/stories">Manage stories</Link></div>
      {params?.saved && <div className="admin-flash" role="status">Saved. Your selection will appear on the website shortly.</div>}
      {params?.error && <div className="admin-flash admin-flash--error" role="alert">{messages[params.error] || "Could not save. Please try again."}</div>}
      {unavailable ? <div className="admin-flash admin-flash--error">Stories could not be loaded. Please try again.</div> : (
        <div className="admin-card"><p className="admin-muted">Select up to 5 published stories to show first. Remaining spaces are filled with the latest published stories by date. If none are selected, the 5 latest stories are shown automatically.</p><HomeStoriesPicker stories={stories} csrf={csrf} /></div>
      )}
    </>
  );
}
