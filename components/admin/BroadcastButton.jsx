"use client";
import { useState } from "react";
import Link from "next/link";

export default function BroadcastButton({ csrf, entity, id, requestId }) {
  const [state, setState] = useState("idle");
  async function submit(event) {
    event.preventDefault();
    if (state === "sending" || state === "queued") return;
    if (!window.confirm("Send this saved item to all newsletter subscribers?")) return;
    const form = new FormData(event.currentTarget);
    setState("sending");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/admin/newsletter-broadcast", { method: "POST", headers: { accept: "application/json" }, body: form, signal: controller.signal });
      if (!response.ok) { setState(response.status === 409 ? "unavailable" : "error"); return; }
      const result = await response.json();
      if (result?.ok !== true) { setState("error"); return; }
      setState("queued");
    } catch { setState("error"); } finally { clearTimeout(timeout); }
  }
  return (
    <form className="newsletter-broadcast-form" action="/api/admin/newsletter-broadcast" method="post" onSubmit={submit}>
      <input type="hidden" name="_csrf" value={csrf} />
      <input type="hidden" name="entity" value={entity} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="request_id" value={requestId} />
      <button className="admin-btn" type="submit" disabled={state === "sending" || state === "queued"}>{state === "sending" ? "Adding to queue…" : state === "queued" ? "Added to queue" : state === "error" ? "Try again" : "Send newsletter"}</button>
      {state === "queued" ? <p className="admin-help" role="status">Queued successfully. <Link href="/admin/newsletter">View newsletter history</Link> for progress.</p> : null}
      {state === "error" ? <p className="admin-help" role="alert">Could not confirm the request. Check <Link href="/admin/newsletter">newsletter history</Link> or try again; this request will not be duplicated.</p> : null}
      {state === "unavailable" ? <p className="admin-help" role="alert">Publish this item and enable newsletters before sending.</p> : null}
    </form>
  );
}
