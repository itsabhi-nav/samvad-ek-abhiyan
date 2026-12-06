import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { dbReady, qAll, qFirst } from "@/lib/db";

export const dynamic = "force-dynamic";

const COUNTS_SQL = `
SELECT
  (SELECT COUNT(*) FROM stories) AS stories,
  (SELECT COUNT(*) FROM stories WHERE status='draft') AS story_drafts,
  (SELECT COUNT(*) FROM people) AS people,
  (SELECT COUNT(*) FROM initiatives) AS initiatives,
  (SELECT COUNT(*) FROM issues) AS issues,
  (SELECT COUNT(*) FROM pathshaala_videos) AS videos,
  (SELECT COUNT(*) FROM media) AS media,
  (SELECT COUNT(*) FROM subscribers) AS subscribers,
  (SELECT COUNT(*) FROM enquiries WHERE read=0) AS unread_enquiries
`;

export default async function Dashboard() {
  await requirePageAdmin();

  const ready = await dbReady();
  let counts = null;
  let recent = [];
  let dbError = null;
  let newsletter = null;

  if (ready) {
    try {
      counts = await qFirst(COUNTS_SQL);
      recent = await qAll(
        "SELECT admin, action, entity, entity_id, created_at FROM audit_log ORDER BY created_at DESC LIMIT 8"
      );
      // Older installations may not have the optional newsletter migration yet.
      try {
        newsletter = await qFirst(`SELECT
          (SELECT value FROM site_settings WHERE key='newsletterEnabled') AS enabled,
          (SELECT value FROM site_settings WHERE key='newsletterSyncError') AS sync_error,
          (SELECT COUNT(*) FROM newsletter_contacts WHERE synced=0) AS contacts_waiting,
          (SELECT COUNT(*) FROM newsletter_jobs WHERE audience_segment IS NULL AND status IN ('pending','processing','draft')) AS pending,
          (SELECT COUNT(*) FROM newsletter_jobs WHERE audience_segment IS NULL AND status='needs_review') AS needs_review,
          (SELECT COUNT(*) FROM newsletter_jobs WHERE audience_segment IS NULL AND status='sent') AS sent`);
      } catch { /* newsletter not installed */ }
    } catch (e) {
      dbError = e?.message || "Database query failed";
    }
  }

  const cards = counts
    ? [
        { label: "Stories", value: counts.stories, href: "/admin/stories" },
        { label: "Draft stories", value: counts.story_drafts, href: "/admin/stories?status=draft" },
        { label: "People", value: counts.people, href: "/admin/people" },
        { label: "Initiatives", value: counts.initiatives, href: "/admin/initiatives" },
        { label: "Issues", value: counts.issues, href: "/admin/issues" },
        { label: "Videos", value: counts.videos, href: "/admin/pathshaala_videos" },
        { label: "Media", value: counts.media, href: "/admin/media" },
        { label: "Subscribers", value: counts.subscribers, href: "/admin/subscribers" },
        { label: "Unread enquiries", value: counts.unread_enquiries, href: "/admin/enquiries" },
      ]
    : [];

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Dashboard</h1>
          <p>Samvad content, media and audience.</p>
        </div>
        <div className="admin-actions">
          <Link className="admin-btn admin-btn--primary" href="/admin/stories/new">
            + New story
          </Link>
          <Link className="admin-btn" href="/admin/media">
            Upload media
          </Link>
        </div>
      </div>

      {!ready ? (
        <div className="admin-card">
          <h2>Database not configured</h2>
          <p className="admin-muted">
            The admin UI is running, but the D1 binding <code>DB</code> is not available. Create the
            database, uncomment the D1 block in <code>wrangler.toml</code>, then apply the schema and
            seed:
          </p>
          <code className="admin-code">npx wrangler d1 create samvad</code>
          <code className="admin-code">npx wrangler d1 execute samvad --remote --file=db/schema.sql</code>
          <code className="admin-code">SITE_URL=https://samvadabhiyaan.com node db/seed.mjs &gt; db/seed.sql</code>
          <code className="admin-code">npx wrangler d1 execute samvad --remote --file=db/seed.sql</code>
          <p className="admin-muted">
            Until then, saving content will fail. The public site keeps using its static fallback.
          </p>
        </div>
      ) : null}

      {dbError ? (
        <div className="admin-flash admin-flash--error">
          Database query failed. Check the D1 binding and schema. ({dbError})
        </div>
      ) : null}

      {newsletter?.enabled === "true" ? (
        <div className={newsletter.needs_review || newsletter.sync_error ? "admin-flash admin-flash--error" : "admin-card"}>
          <strong>Newsletter:</strong> {Number(newsletter.pending)} waiting, {Number(newsletter.sent)} submitted to Resend.
          {newsletter.needs_review ? ` ${newsletter.needs_review} need attention; check the Resend dashboard before retrying.` : ""}
          {newsletter.sync_error ? ` Subscriber sync needs attention (${Number(newsletter.contacts_waiting)} waiting). Check Resend account limits or contact support.` : ""}
        </div>
      ) : null}

      {counts ? (
        <div className="admin-grid">
          {cards.map((c) => (
            <Link key={c.label} className="admin-stat" href={c.href} style={{ textDecoration: "none", color: "inherit" }}>
              <b>{Number(c.value || 0)}</b>
              <span>{c.label}</span>
            </Link>
          ))}
        </div>
      ) : null}

      <div className="admin-card" style={{ marginTop: 18 }}>
        <h2>Recent activity</h2>
        {recent.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--cards">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>ID</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r, i) => (
                  <tr key={`${r.created_at}-${i}`}>
                    <td data-label="When">{r.created_at}</td>
                    <td data-label="Admin">{r.admin || "—"}</td>
                    <td data-label="Action">
                      <span className="admin-badge">{r.action}</span>
                    </td>
                    <td data-label="Entity">{r.entity}</td>
                    <td data-label="ID">{r.entity_id || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">No audit entries yet.</p>
        )}
      </div>

      <div className="admin-card">
        <h2>Quick links</h2>
        <div className="admin-actions">
          <Link className="admin-btn" href="/admin/subscribers">
            Subscribers
          </Link>
          <Link className="admin-btn" href="/admin/enquiries">
            Enquiries
          </Link>
          <Link className="admin-btn" href="/admin/site">
            Site details
          </Link>
          <Link className="admin-btn" href="/admin/audit">
            Activity log
          </Link>
        </div>
      </div>
    </>
  );
}
