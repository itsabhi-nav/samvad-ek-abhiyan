import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import { qFirst } from "@/lib/db";
import { cfEnv } from "@/lib/cf";
import NewsletterRefresh from "@/components/admin/NewsletterRefresh";

export const dynamic = "force-dynamic";
const events={sent:"Sent",delivered:"Delivered",bounced:"Bounced",suppressed:"Suppressed"};
const labels={stories:"Story",initiatives:"Initiative",issues:"Magazine",pathshaala_videos:"PathShaala"};
function title(value) { try { const item=JSON.parse(value); return item.hi || item.en || "Untitled"; } catch { return value || "Untitled"; } }
function state(value) { return ({ pending:"Waiting for subscriber sync and schedule",draft:"Waiting",processing:"Sending to Resend",sent:"Submitted to Resend",needs_review:"Needs attention",cancelled:"Cancelled — content no longer available" })[value] || value; }

export default async function NewsletterDetail({params,searchParams}) {
  await requirePageAdmin();
  const {id}=await params; const sp=await searchParams;
  if (!/^\d+$/.test(id)) notFound();
  const job=await qFirst("SELECT * FROM newsletter_jobs WHERE id=? AND audience_segment IS NULL",[Number(id)]);
  if (!job) notFound();
  const type=Object.hasOwn(events,sp?.type) ? sp.type : "delivered";
  const after=typeof sp?.after==="string" && sp.after.length<=200 ? sp.after : "";
  let rows=[],hasMore=false,providerError=false,providerStatus=null;
  if (job.broadcast_id) {
    try {
      const env=await cfEnv(); if (!env.RESEND_API_KEY) throw Error("not configured");
      const query=new URLSearchParams({type,limit:"50"}); if(after)query.set("after",after);
      const [response,detail]=await Promise.all([
        fetch(`https://api.resend.com/broadcasts/${encodeURIComponent(job.broadcast_id)}/recipients?${query}`,{headers:{authorization:`Bearer ${env.RESEND_API_KEY}`},cache:"no-store"}),
        fetch(`https://api.resend.com/broadcasts/${encodeURIComponent(job.broadcast_id)}`,{headers:{authorization:`Bearer ${env.RESEND_API_KEY}`},cache:"no-store"})
      ]);
      if(!response.ok)throw Error("provider unavailable");
      const payload=await response.json(); rows=Array.isArray(payload.data)?payload.data:[]; hasMore=payload.has_more===true;
      if(detail.ok)providerStatus=(await detail.json()).status;
    } catch { providerError=true; }
  }
  const next=hasMore && rows.length ? rows[rows.length-1].id : null;
  return <>
    <div className="admin-head"><div><p><Link href="/admin/newsletter">← Newsletter history</Link></p><h1>{title(job.title)}</h1><p>{labels[job.entity] || "Newsletter"} · {String(job.entity_id).includes(":manual:") ? "Repeat broadcast" : "New publication"}</p></div></div>
    <div className="admin-card"><h2>Broadcast status</h2><p><strong>{state(job.status)}</strong>{providerStatus ? ` · Resend: ${providerStatus}` : ""}</p>
    {["pending","draft","processing"].includes(job.status) || providerStatus === "queued" ? <NewsletterRefresh /> : null}
    {job.status==="pending" || job.status==="draft" ? <p className="admin-muted">This is waiting for subscriber sync and the next scheduled run. No recipient list is available yet.</p> : null}
    {job.status==="needs_review" ? <p className="admin-muted">Sending could not be confirmed. Check Resend before sending this item again to avoid duplicate emails.</p> : null}
    {job.status==="sent" ? <p className="admin-muted">Submitted means Resend accepted the broadcast. Delivered means a recipient’s mail server accepted it; it may still appear in Spam.</p> : null}</div>
    <div className="admin-card"><h2>Recipients</h2><div className="newsletter-tabs">{Object.entries(events).map(([key,label])=><Link key={key} href={`/admin/newsletter/${id}?type=${key}`} aria-current={type===key?"page":undefined}>{label}</Link>)}</div>
    {!job.broadcast_id ? <p className="admin-empty">{job.status === "cancelled" ? "No email was sent for this cancelled newsletter." : "Recipient details will appear after the broadcast reaches Resend."}</p> : providerError ? <p className="admin-empty">Could not load recipient details from Resend. Please try again.</p> : rows.length ? <><p className="admin-muted">{events[type]} recipients</p><div className="newsletter-recipients">{rows.map((row,index)=><div key={row.id || index}>{row.email}</div>)}</div>{next ? <div className="admin-actions" style={{marginTop:16}}><Link className="admin-btn" href={`/admin/newsletter/${id}?type=${type}&after=${encodeURIComponent(next)}`}>More recipients →</Link></div> : null}</> : <p className="admin-empty">No {events[type].toLowerCase()} recipients reported yet.</p>}</div>
  </>;
}
