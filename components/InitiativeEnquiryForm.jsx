"use client";
import { useId, useState } from "react";
import { submitEnquiry } from "@/lib/api";
import { WhatsAppIcon, CheckIcon } from "./Icons";

const PHONE = /^[+\d][\d\s-]{8,14}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Field({ id, label, error, children }) {
  return (
    <div className="field" data-invalid={error ? "true" : "false"}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="err">{error}</span>}
    </div>
  );
}

// No backend is assumed: submitting opens a prefilled WhatsApp chat the user sends from there.
export default function InitiativeEnquiryForm({ t, initialTopic = "question", context = "" }) {
  const site = t.site;
  const f = t.initiativesPage.enquire;
  const uid = useId();
  const id = (k) => `ini-enquiry-${k}-${uid}`;
  const [v, setV] = useState({ name: "", phone: "", email: "", topic: initialTopic, message: "" });
  const [err, setErr] = useState({});
  const [wa, setWa] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  function buildLink() {
    const lines = [
      f.formTitle,
      `${f.name}: ${v.name.trim()}`,
      `${f.phone}: ${v.phone.trim()}`,
      ...(v.email.trim() ? [`${f.email}: ${v.email.trim()}`] : []),
      ...(context ? [`${f.contextLabel}: ${context}`] : []),
      `${f.topic}: ${f.topics[v.topic]}`,
      `${f.message}: ${v.message.trim()}`,
    ];
    return `https://wa.me/${site.phoneRaw}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function onSubmit(e) {
    e.preventDefault();
    const problems = {};
    if (!v.name.trim()) problems.name = f.errRequired;
    if (!v.phone.trim()) problems.phone = f.errRequired;
    else if (!PHONE.test(v.phone.trim())) problems.phone = f.errPhone;
    if (v.email.trim() && !EMAIL.test(v.email.trim())) problems.email = f.errEmail;
    if (!v.message.trim()) problems.message = f.errRequired;
    setErr(problems);
    if (Object.keys(problems).length) {
      document.getElementById(id(Object.keys(problems)[0]))?.focus();
      return;
    }
    const link = buildLink();
    setWa(link);
    setBusy(true);
    submitEnquiry({
      name: v.name,
      phone: v.phone,
      email: v.email,
      message: v.message,
      type: "initiative",
      initiative: context,
      source: `initiative:${v.topic}`,
    })
      .catch(() => ({ ok: false }))
      .then((r) => {
        setBusy(false);
        if (r?.ok) setSent(true);
        else setErr({ message: f.unavailable || f.errRequired });
      });
  }

  if (sent) {
    return (
      <div className="form-ok ini-form-ok" role="status">
        <span className="form-ok-icon"><CheckIcon /></span>
        <h3>{f.okTitle}</h3>
        <p>{f.okText}</p>
        <a className="btn btn--primary" href={wa} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon />{f.openAgain}
        </a>
      </div>
    );
  }

  return (
    <form className="form ini-form" onSubmit={onSubmit} noValidate>
      <Field id={id("name")} label={f.name} error={err.name}>
        <input id={id("name")} autoComplete="name" value={v.name} onChange={set("name")} />
      </Field>
      <div className="form-row">
        <Field id={id("phone")} label={f.phone} error={err.phone}>
          <input id={id("phone")} type="tel" inputMode="tel" autoComplete="tel" value={v.phone} onChange={set("phone")} />
        </Field>
        <Field id={id("email")} label={f.email} error={err.email}>
          <input id={id("email")} type="email" autoComplete="email" value={v.email} onChange={set("email")} />
        </Field>
      </div>
      <Field id={id("topic")} label={f.topic} error={err.topic}>
        <select id={id("topic")} value={v.topic} onChange={set("topic")}>
          {Object.entries(f.topics).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </Field>
      <Field id={id("message")} label={f.message} error={err.message}>
        <textarea id={id("message")} rows="4" value={v.message} onChange={set("message")} />
      </Field>
      <button className="btn btn--primary" type="submit" disabled={busy}>
        <WhatsAppIcon />{busy ? "Sending…" : f.send}
      </button>
      <span className="hint">{f.privacy}</span>
    </form>
  );
}
