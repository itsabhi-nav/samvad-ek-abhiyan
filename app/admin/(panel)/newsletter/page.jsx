import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { qAll, qFirst } from "@/lib/db";
import NewsletterRefresh from "@/components/admin/NewsletterRefresh";

export const dynamic = "force-dynamic";
const types = { stories: "Story", initiatives: "Initiative", issues: "Magazine", pathshaala_videos: "PathShaala" };
function title(value) { try { const item=JSON.parse(value); return item.hi || item.en || "Untitled"; } catch { return value || "Untitled"; } }
function when(value) { const date=new Date(String(value).replace(" ","T")+"Z"); return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { timeZone:"Asia/Kolkata", dateStyle:"medium", timeStyle:"short" }); }
function status(value) { return ({ pending:"Waiting", draft:"Waiting", processing:"Sending", sent:"Submitted to Resend", needs_review:"Needs attention", cancelled:"Cancelled" })[value] || "Waiting"; }

export default async function NewsletterHistory({searchParams}) {
  await requirePageAdmin();
  const sp=await searchParams; const before=/^\d+$/.test(String(sp?.before || "")) ? Number(sp.before) : null;
  let jobs=[], settings=null, error=false;
  try {
    jobs=await qAll(`SELECT id,entity,entity_id,title,status,created_at,broadcast_id FROM newsletter_jobs WHERE audience_segment IS NULL ${before ? "AND id < ?" : ""} ORDER BY id DESC LIMIT 51`, before ? [before] : []);
    settings=await qFirst("SELECT (SELECT value FROM site_settings WHERE key='newsletterEnabled') AS enabled, (SELECT value FROM site_settings WHERE key='newsletterSyncError') AS sync_error, (SELECT COUNT(*) FROM newsletter_contacts WHERE synced=0) AS contacts_waiting");
  } catch { error=true; }
  const more=jobs.length>50; jobs=jobs.slice(0,50);
  return <>
    <div className="admin-head"><div><h1>Newsletter history</h1><p>See what was queued, sent and delivered.</p></div><div className="admin-actions"><Link className="admin-btn" href="/admin/subscribers">Subscribers</Link><Link className="admin-btn" href="/admin">Dashboard</Link></div></div>
    {error ? <div className="admin-flash admin-flash--error">Newsletter history is unavailable. Please try again.</div> : null}
    {settings?.sync_error ? <div className="admin-flash admin-flash--error">Subscriber sync needs attention. {Number(settings.contacts_waiting)} subscriber(s) are waiting; broadcasts wait until sync catches up.</div> : null}
    {settings && settings.enabled!=="true" ? <div className="admin-flash">Automatic newsletter sending is currently off.</div> : null}
    <div className="admin-card"><div className="newsletter-list-heading"><div><h2>Broadcasts</h2><p className="admin-muted">Open an item to see recipient delivery details.</p></div></div>
    {jobs.some(job=>["pending","draft","processing"].includes(job.status)) ? <NewsletterRefresh /> : null}
    {jobs.length ? <div className="newsletter-history">{jobs.map(job=><Link className="newsletter-row" href={`/admin/newsletter/${job.id}`} key={job.id}><span className="newsletter-row__main"><strong>{title(job.title)}</strong><small>{types[job.entity] || "Newsletter"} · {String(job.entity_id).includes(":manual:") ? "Repeat broadcast" : "New publication"} · {when(job.created_at)}</small></span><span className={`newsletter-status newsletter-status--${job.status}`}>{status(job.status)}</span><span aria-hidden="true">→</span></Link>)}</div> : <p className="admin-empty">No newsletters have been queued yet. Published items and items sent again will appear here.</p>}
    {more ? <div className="admin-actions" style={{marginTop:16}}><Link className="admin-btn" href={`/admin/newsletter?before=${jobs.at(-1).id}`}>Older newsletters →</Link></div> : null}</div>
  </>;
}
