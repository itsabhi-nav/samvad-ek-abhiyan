// Durable newsletter delivery. Resend owns suppression and unsubscribe state.
const API = "https://api.resend.com";
const paths = { stories: "stories", initiatives: "initiatives", issues: "magazine", pathshaala_videos: "pathshaala" };
const labels = { stories: "Story / कहानी", initiatives: "Initiative / पहल", issues: "Magazine / पत्रिका", pathshaala_videos: "PathShaala / पाठशाला" };

async function resend(key, path, init = {}, intervalMs = 125) {
  // Resend allows 10 API requests/second on this account. Pace each request so
  // one 10-contact batch does not exceed that rate under normal operation.
  if (intervalMs > 0) await new Promise((resolve) => setTimeout(resolve, intervalMs));
  const response = await fetch(`${API}${path}`, { ...init, headers: { authorization: `Bearer ${key}`, "content-type": "application/json", ...init.headers } });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
}
function localized(value) {
  try { const x = JSON.parse(value); return [x.hi, x.en].filter(Boolean).join(" / "); } catch { return String(value || ""); }
}
function message(job, env) {
  const title = localized(job.title).replace(/[\r\n]+/g, " ").slice(0, 300);
  const path = paths[job.entity];
  if (!path) throw new Error("Unknown content type");
  const suffix = job.entity === "pathshaala_videos" ? "" : `/${encodeURIComponent(job.slug)}`;
  const url = `https://samvadabhiyaan.com/hi/${path}${suffix}`;
  const test = Boolean(job.audience_segment);
  return { segment_id: job.audience_segment || env.RESEND_SEGMENT_ID, from: env.NEWSLETTER_FROM, name: `Samvad ${job.entity} ${job.entity_id}`.slice(0,70), subject: `${test ? "[TEST] " : ""}${title}`, text: `${test ? "यह एक टेस्ट ईमेल है। / This is a test email.\n\n" : ""}${labels[job.entity]}\n\n${title}\n\n${url}\n\nसदस्यता समाप्त करें / Unsubscribe: {{{RESEND_UNSUBSCRIBE_URL}}}` };
}
async function syncContact(db, env, row) {
  const email = encodeURIComponent(row.email);
  const interval = env.NEWSLETTER_REQUEST_INTERVAL_MS === undefined ? 125 : Number(env.NEWSLETTER_REQUEST_INTERVAL_MS);
  let found = await resend(env.RESEND_API_KEY, `/contacts/${email}`, {}, interval);
  const existing = found.status !== 404;
  if (!existing) {
    found = await resend(env.RESEND_API_KEY, "/contacts", { method: "POST", body: JSON.stringify({ email: row.email, first_name: row.name, segments: [{ id: env.RESEND_SEGMENT_ID }] }) }, interval);
    if (!found.ok) throw new Error(`contact create: ${found.status}`);
  } else if (!found.ok) throw new Error(`contact lookup: ${found.status}`);
  // Never turn an existing unsubscribed contact back on.
  if (existing) {
    const add = await resend(env.RESEND_API_KEY, `/contacts/${email}/segments/${encodeURIComponent(env.RESEND_SEGMENT_ID)}`, { method: "POST" }, interval);
    if (!add.ok) throw new Error(`segment add: ${add.status}`);
  }
  return db.prepare("UPDATE newsletter_contacts SET synced = 1, queued_until = NULL WHERE subscriber_id = ? AND generation = ?").bind(row.subscriber_id, row.generation);
}

async function enqueueContacts(db, queue) {
  // A lease prevents duplicate messages on overlapping cron runs. D1 remains
  // authoritative, so an interrupted send or an expired message is retried.
  const claimed = await db.prepare(`UPDATE newsletter_contacts SET queued_until = datetime('now','+30 minutes')
    WHERE subscriber_id IN (
      SELECT c.subscriber_id FROM newsletter_contacts c JOIN subscribers s ON s.id = c.subscriber_id
      WHERE c.synced = 0 AND s.consent = 1 AND (c.queued_until IS NULL OR c.queued_until < datetime('now'))
      ORDER BY c.updated_at LIMIT 50
    ) RETURNING subscriber_id, generation`).all();
  const rows = claimed.results || [];
  if (!rows.length) return;
  try {
    await queue.sendBatch(rows.map((row) => ({ body: { id: row.subscriber_id, generation: row.generation } })));
  } catch (error) {
    await db.batch(rows.map((row) => db.prepare("UPDATE newsletter_contacts SET queued_until = NULL WHERE subscriber_id = ? AND generation = ?").bind(row.subscriber_id, row.generation)));
    throw error;
  }
}

export async function processNewsletterQueue(batch, env) {
  const db = env.DB;
  for (const msg of batch.messages) {
    const { id, generation } = msg.body || {};
    if (typeof id !== "string" || !Number.isInteger(generation)) { msg.ack(); continue; }
    try {
      const row = await db.prepare(`SELECT c.subscriber_id,c.generation,s.email,s.name FROM newsletter_contacts c
        JOIN subscribers s ON s.id=c.subscriber_id WHERE c.subscriber_id=? AND c.generation=? AND c.synced=0 AND s.consent=1`).bind(id, generation).first();
      if (!row) { msg.ack(); continue; }
      const update = await syncContact(db, env, row);
      await update.run();
      await db.prepare("DELETE FROM site_settings WHERE key = 'newsletterSyncError'").run();
      msg.ack();
    } catch (error) {
      console.error("[newsletter] queued contact failed", error.message);
      try { await db.prepare("INSERT INTO site_settings(key,value) VALUES ('newsletterSyncError',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(error.message).slice(0,200)).run(); } catch { /* D1 remains the retry source. */ }
      msg.retry({ delaySeconds: 60 });
    }
  }
}

export async function processNewsletter(env, { syncOnly = false } = {}) {
  if (!env.DB || !env.RESEND_API_KEY || !env.RESEND_SEGMENT_ID || !env.NEWSLETTER_FROM) return;
  const db = env.DB;
  const enabled = await db.prepare("SELECT value FROM site_settings WHERE key = 'newsletterEnabled'").first();
  const syncEnabled = await db.prepare("SELECT value FROM site_settings WHERE key = 'newsletterSyncEnabled'").first();
  if (enabled?.value !== "true" && syncEnabled?.value !== "true") return;
  await db.prepare("UPDATE newsletter_jobs SET status = 'needs_review', last_error = 'Delivery interrupted; check Resend before retrying.' WHERE status = 'processing' AND started_at < datetime('now', '-15 minutes')").run();
  if (env.NEWSLETTER_SYNC_QUEUE && !syncOnly) {
    await enqueueContacts(db, env.NEWSLETTER_SYNC_QUEUE);
    const outstanding = await db.prepare("SELECT 1 AS pending FROM newsletter_contacts c JOIN subscribers s ON s.id = c.subscriber_id WHERE c.synced = 0 AND s.consent = 1 LIMIT 1").first();
    if (outstanding) return;
  } else {
  const pending = await db.prepare("SELECT c.subscriber_id, c.generation, s.email, s.name FROM newsletter_contacts c JOIN subscribers s ON s.id = c.subscriber_id WHERE c.synced = 0 AND s.consent = 1 ORDER BY c.updated_at LIMIT 10").all();
  const completed = [];
  let syncFailed = false;
  let syncError = "";
  for (const row of pending.results || []) {
    try { completed.push(await syncContact(db, env, row)); } catch (error) { console.error("[newsletter] contact sync failed", error.message); syncFailed = true; syncError = String(error.message).slice(0, 200); break; }
    // Preserve progress if Cloudflare interrupts a long batch. A D1 batch counts
    // as one query, leaving room under the free plan's subrequest limit.
    if (completed.length === 5) await db.batch(completed.splice(0));
  }
  if (completed.length) await db.batch(completed);
  if (syncFailed) {
    await db.prepare("INSERT INTO site_settings(key,value) VALUES ('newsletterSyncError',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(syncError).run();
    return;
  }
  if ((pending.results || []).length) await db.prepare("DELETE FROM site_settings WHERE key = 'newsletterSyncError'").run();
  // Leave sending for a separate invocation after any batch; even a partially
  // full batch plus a broadcast could exceed Workers Free's subrequest limit.
  if ((pending.results || []).length) return;
  }
  // New signups can arrive while processing. Send only after sync has caught up.
  const remaining = await db.prepare("SELECT 1 AS pending FROM newsletter_contacts c JOIN subscribers s ON s.id = c.subscriber_id WHERE c.synced = 0 AND s.consent = 1 LIMIT 1").first();
  if (remaining) return;
  if (syncOnly || enabled?.value !== "true") return; // Contact sync may be tested without sending.
  const job = await db.prepare("SELECT * FROM newsletter_jobs WHERE status IN ('pending','draft') ORDER BY id LIMIT 1").first();
  if (!job) return;
  // Atomically claim the job. If a request has an ambiguous outcome it is left
  // for manual review, avoiding a duplicate mass send.
  const claim = await db.prepare("UPDATE newsletter_jobs SET status = 'processing', started_at = datetime('now') WHERE id = ? AND status = ?").bind(job.id, job.status).run();
  if (!claim.meta?.changes) return;
  try {
    let broadcastId = job.broadcast_id;
    if (!broadcastId) {
      const created = await resend(env.RESEND_API_KEY, "/broadcasts", { method: "POST", body: JSON.stringify(message(job, env)) });
      if (!created.ok || !created.data.id) {
        const error = new Error(`broadcast create: ${created.status}`);
        error.retry = created.status === 429;
        throw error;
      }
      broadcastId = created.data.id;
      await db.prepare("UPDATE newsletter_jobs SET broadcast_id = ? WHERE id = ?").bind(broadcastId, job.id).run();
    }
    const sent = await resend(env.RESEND_API_KEY, `/broadcasts/${encodeURIComponent(broadcastId)}/send`, { method: "POST", body: "{}" });
    if (!sent.ok) {
      const error = new Error(`broadcast send: ${sent.status}`);
      error.retry = sent.status === 429;
      throw error;
    }
    await db.prepare("UPDATE newsletter_jobs SET status = 'sent', last_error = NULL WHERE id = ?").bind(job.id).run();
  } catch (error) {
    console.error("[newsletter] delivery stopped", job.id, error.message);
    await db.prepare("UPDATE newsletter_jobs SET status = ?, last_error = ? WHERE id = ?").bind(error.retry ? "pending" : "needs_review", String(error.message).slice(0,300), job.id).run();
  }
}
