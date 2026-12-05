// Email notification for new enquiries.
//
// Every enquiry is saved in D1 first. This is best-effort: if email is not
// configured yet, the enquiry is still stored and the admin can read it.
//
// Providers (first available wins):
//   1. Cloudflare Email binding  -> env.EMAIL.send(...)   (Email Routing)
//   2. Resend HTTP API           -> env.RESEND_API_KEY
//
// Required variables:
//   ENQUIRY_EMAIL_TO    = owner inbox (comma separated allowed)
//   ENQUIRY_EMAIL_FROM  = verified sender address

import { cfEnv } from "./cf.js";

function list(value) {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildMessage(e) {
  const lines = [
    `Type: ${e.type || "contact"}`,
    `Name: ${e.name || "-"}`,
    `Email: ${e.email || "-"}`,
    `Phone: ${e.phone || "-"}`,
    e.initiative ? `Initiative: ${e.initiative}` : null,
    e.source ? `Source: ${e.source}` : null,
    e.lang ? `Language: ${e.lang}` : null,
    "",
    "Message:",
    e.message || "(empty)",
    "",
    `Saved at: ${new Date().toISOString()}`,
  ];
  return lines.filter((line) => line !== null).join("\n");
}

export async function sendEnquiryEmail(enquiry) {
  try {
    const env = await cfEnv();
    const to = list(env.ENQUIRY_EMAIL_TO);
    const from = String(env.ENQUIRY_EMAIL_FROM || "").trim();
    if (!to.length || !from) return { sent: false, reason: "not-configured" };

    const subject = `New enquiry: ${enquiry.type || "contact"}${enquiry.name ? ` - ${enquiry.name}` : ""}`;
    const text = buildMessage(enquiry);

    if (env.EMAIL && typeof env.EMAIL.send === "function") {
      await env.EMAIL.send({ to, from, subject, text });
      return { sent: true, via: "email-binding" };
    }

    if (env.RESEND_API_KEY) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ from, to, subject, text }),
      });
      if (!res.ok) {
        console.warn("[notify] Resend failed:", res.status, (await res.text().catch(() => "")).slice(0, 300));
        return { sent: false, reason: `resend-${res.status}` };
      }
      return { sent: true, via: "resend" };
    }

    return { sent: false, reason: "no-provider" };
  } catch (e) {
    console.warn("[notify] email failed:", e?.message || e);
    return { sent: false, reason: String(e?.message || e) };
  }
}
