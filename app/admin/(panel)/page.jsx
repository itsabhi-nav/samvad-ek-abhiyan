import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { dbReady, qAll, qFirst } from "@/lib/db";

export const dynamic = "force-dynamic";
const types={stories:"Story",initiatives:"Initiative",issues:"Magazine",pathshaala_videos:"PathShaala"};
function title(value) { try { const item=JSON.parse(value); return item.hi || item.en || "Untitled"; } catch { return value || "Untitled"; } }
function when(value) { const date=new Date(String(value).replace(" ","T")+"Z"); return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", {timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}); }
function status(value) { return ({pending:"Waiting",draft:"Waiting",processing:"Sending",sent:"Submitted",needs_review:"Needs attention"})[value] || value; }

export default async function Dashboard() {
  await requirePageAdmin();
  let counts=null, newsletter=null, recent=[],error=false;
  if (await dbReady()) {
    try {
      counts=await qFirst(`SELECT (SELECT COUNT(*) FROM stories WHERE status='draft') AS drafts,
        (SELECT COUNT(*) FROM subscribers WHERE consent=1) AS subscribers,
        (SELECT COUNT(*) FROM enquiries WHERE read=0) AS enquiries`);
      newsletter=await qFirst(`SELECT (SELECT value FROM site_settings WHERE key='newsletterEnabled') AS enabled,
        (SELECT value FROM site_settings WHERE key='newsletterSyncError') AS sync_error,
        (SELECT COUNT(*) FROM newsletter_contacts WHERE synced=0) AS contacts_waiting,
        (SELECT COUNT(*) FROM newsletter_jobs WHERE audience_segment IS NULL AND status IN ('pending','processing','draft')) AS pending,
        (SELECT COUNT(*) FROM newsletter_jobs WHERE audience_segment IS NULL AND status='needs_review') AS needs_review`);
      recent=await qAll("SELECT id,entity,title,status,created_at FROM newsletter_jobs WHERE audience_segment IS NULL AND status != 'cancelled' ORDER BY id DESC LIMIT 4");
    } catch { error=true; }
  } else error=true;
  return <>
    <div className="admin-head"><div><span className="dashboard-eyebrow">SAMVAD EK ABHIYAAN</span><h1>Dashboard</h1><p>Your content and community at a glance.</p></div><div className="admin-actions"><Link className="admin-btn admin-btn--primary" href="/admin/stories/new">+ New story</Link><Link className="admin-btn" href="/admin/issues/new">+ New magazine issue</Link></div></div>
    {error ? <div className="admin-flash admin-flash--error">Dashboard information is temporarily unavailable. Please try again.</div> : null}
    {newsletter?.sync_error || newsletter?.needs_review ? <div className="admin-flash admin-flash--error">Newsletter needs attention. <Link href="/admin/newsletter">Review newsletter history →</Link></div> : null}
    {counts ? <div className="dashboard-overview"><Link href="/admin/stories?status=draft" className="dashboard-metric"><span>Draft stories</span><strong>{Number(counts.drafts)}</strong><small>Continue writing →</small></Link><Link href="/admin/enquiries" className="dashboard-metric"><span>Unread enquiries</span><strong>{Number(counts.enquiries)}</strong><small>Open inbox →</small></Link><Link href="/admin/subscribers" className="dashboard-metric"><span>Subscribers</span><strong>{Number(counts.subscribers)}</strong><small>View audience →</small></Link></div> : null}
    <div className="dashboard-layout"><section className="admin-card dashboard-publish"><div className="dashboard-section-heading"><div><h2>Manage content</h2><p className="admin-muted">Create or update what appears on the website.</p></div></div><div className="dashboard-links"><Link href="/admin/stories"><span><strong>Stories</strong><small>Articles and features</small></span><b>→</b></Link><Link href="/admin/issues"><span><strong>Magazine</strong><small>Issues and PDFs</small></span><b>→</b></Link><Link href="/admin/initiatives"><span><strong>Initiatives</strong><small>Projects and programmes</small></span><b>→</b></Link><Link href="/admin/pathshaala_videos"><span><strong>PathShaala</strong><small>Learning videos</small></span><b>→</b></Link></div></section>
    <section className="admin-card dashboard-newsletter"><div className="dashboard-section-heading"><div><h2>Newsletter</h2><p className="admin-muted">{newsletter?.enabled==="true" ? "Automatic updates are on" : "Automatic updates are off"}</p></div><Link href="/admin/newsletter">View history →</Link></div>
      {newsletter ? <p className="dashboard-queue"><strong>{Number(newsletter.pending)}</strong> waiting to send{newsletter.contacts_waiting ? ` · ${Number(newsletter.contacts_waiting)} subscribers syncing` : ""}</p> : null}
      {recent.length ? <div className="dashboard-recent">{recent.map(job=><Link href={`/admin/newsletter/${job.id}`} key={job.id}><span><strong>{title(job.title)}</strong><small>{types[job.entity] || "Newsletter"} · {when(job.created_at)}</small></span><span className={`newsletter-status newsletter-status--${job.status}`}>{status(job.status)}</span></Link>)}</div> : <p className="admin-empty">No newsletters queued yet.</p>}
    </section></div>
    <div className="dashboard-footer-links"><Link href="/admin/home-stories">Homepage stories →</Link><Link href="/admin/home-topics">Homepage topics →</Link><Link href="/admin/media">Media library →</Link><Link href="/admin/site">Site details →</Link></div>
  </>;
}
