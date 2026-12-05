// Subscriber + enquiry submission. Now backed by real API routes -> Cloudflare D1.
// Keeps the original { ok } contract. (Was frontend-only stubs.)
export async function submitSubscriber(data) {
  try {
    const res = await fetch("/api/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...data, source: data.source || "subscribe" }),
    });
    const result = await res.json();
    return res.ok && result.stored !== false ? result : { ...result, ok: false };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

export async function submitEnquiry(data) {
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    return res.ok && result.stored !== false ? result : { ...result, ok: false };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}
