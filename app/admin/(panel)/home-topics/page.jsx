import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { qAll, qFirst } from "@/lib/db";
import HomeTopicsPicker from "@/components/admin/HomeTopicsPicker";
import { resolveHomeTopics } from "@/lib/home-topics.mjs";

export const dynamic = "force-dynamic";

export default async function HomeTopics({ searchParams }) {
  const { csrf } = await requirePageAdmin();
  const params = await searchParams;
  let topics = [], selectedIds = [], unavailable = false, usingDefault = false;
  try {
    const rows = await qAll("SELECT id, name, image FROM story_categories WHERE status='published' ORDER BY ord ASC");
    const setting = await qFirst("SELECT value FROM site_settings WHERE key='homepageTopics'");
    let stored = null;
    try { stored = JSON.parse(setting?.value || "null"); } catch { /* Use the default topics. */ }
    usingDefault = !Array.isArray(stored) && !Array.isArray(stored?.ids);
    topics = rows.map((row) => {
      let title = {};
      try { title = JSON.parse(row.name || "{}"); } catch { /* Use a readable fallback. */ }
      return { id: row.id, title: title.en || title.hi || "Untitled topic", hindiTitle: title.hi || "", image: row.image };
    });
    selectedIds = resolveHomeTopics(topics, stored).map(topic => topic.id);
  } catch { unavailable = true; }
  const messages = { limit: "Choose up to 6 topics.", invalid: "A selected topic is no longer published. Refresh and try again.", db: "Could not save. Please try again.", csrf: "Security check failed. Refresh and try again." };
  return <>
    <div className="admin-head"><div><h1>Homepage topics</h1><p>Choose the topics shown on the homepage.</p></div><Link className="admin-btn" href="/admin/story_categories">Manage story categories</Link></div>
    {params?.saved && <div className="admin-flash" role="status">Saved. Your selection will appear on the website shortly.</div>}
    {params?.error && <div className="admin-flash admin-flash--error" role="alert">{messages[params.error] || "Could not save. Please try again."}</div>}
    {unavailable ? <div className="admin-flash admin-flash--error">Topics could not be loaded. Please try again.</div> : <div className="admin-card">
      <p className="admin-muted">Select up to 6 published topics. Only selected topics appear on the homepage. If none are selected, the section is hidden. All published categories remain available on the Stories page.</p>
      {usingDefault && <p className="admin-note">The first 6 published categories are currently shown by default. Save your selection to choose exactly which topics appear.</p>}
      <HomeTopicsPicker topics={topics} initialSelectedIds={selectedIds} csrf={csrf} />
    </div>}
  </>;
}
