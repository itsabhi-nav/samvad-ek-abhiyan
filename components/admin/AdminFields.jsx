"use client";

import { useState } from "react";
import { Counter } from "./LimitedFields";

async function uploadFile(file, csrf) {
  const isPdf = file.type === "application/pdf";
  const isImage = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"].includes(file.type);
  if (!isPdf && !isImage) throw new Error("file-type");
  if (file.size > (isPdf ? 25 : 10) * 1024 * 1024) throw new Error(isPdf ? "pdf-size" : "image-size");
  const fd = new FormData();
  fd.append("_csrf", csrf);
  fd.append("file", file);
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: fd,
    headers: { Accept: "application/json" },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "upload-failed");
  return data;
}

const UPLOAD_ERRORS = {
  r2: "File storage is not ready yet.",
  upload: "This file could not be uploaded. Use a JPG, PNG, WebP or PDF under the size limit.",
  validation: "Please choose a file.",
  csrf: "Security check failed. Reload the page and try again.",
  "file-type": "Choose a JPG, PNG, WebP, GIF, AVIF or PDF file.",
  "image-size": "This photo is too large. Choose one under 10 MB.",
  "pdf-size": "This PDF is too large. Choose one under 25 MB.",
};

function uploadError(code) {
  return UPLOAD_ERRORS[code] || "Upload failed. Please try again.";
}

// ---------- photo / file picker ----------

function normalizeUrl(value) {
  if (!value) return "";
  const s = String(value);
  if (s.trim().startsWith("{")) {
    try {
      const o = JSON.parse(s);
      return o?.en?.href || o?.hi?.href || "";
    } catch {
      return s;
    }
  }
  return s;
}

export function MediaField({ name, initialValue, csrf, accept = "image/*" }) {
  const [url, setUrl] = useState(() => normalizeUrl(initialValue));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isPdf = /\.pdf($|\?)/i.test(url) || accept === "application/pdf";

  async function onPick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const data = await uploadFile(file, csrf);
      setUrl(data.url || "");
    } catch (e) {
      setError(uploadError(e.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-upload">
      <input type="hidden" name={name} value={url} />
      {url ? (
        <div className="admin-upload__preview">
          {isPdf ? (
            <a className="admin-btn" href={url} target="_blank" rel="noreferrer">
              Open uploaded PDF
            </a>
          ) : (
            <img src={url} alt="" loading="lazy" />
          )}
          <button type="button" className="admin-btn" onClick={() => setUrl("")}>
            Remove
          </button>
        </div>
      ) : null}
      <label className={`admin-upload__pick${busy ? " is-busy" : ""}`}>
        <span>{busy ? "Uploading…" : url ? "Replace file" : "Choose file"}</span>
        <input type="file" accept={accept} onChange={onPick} disabled={busy} />
      </label>
      <span className="admin-help admin-help--limit">
        {accept === "application/pdf"
          ? "PDF · Max 25 MB *"
          : "JPG, PNG, WebP, GIF or AVIF · Max 10 MB *"}
      </span>
      {accept === "application/pdf" ? null : (
        <span className="admin-help">Upload straight from your phone or computer.</span>
      )}
      {error ? <span className="admin-help admin-help--error">{error}</span> : null}
    </div>
  );
}

// ---------- quick facts ----------

const emptyFact = () => ({ l: { hi: "", en: "" }, v: { hi: "", en: "" } });

function readFacts(value) {
  try {
    const arr = JSON.parse(value || "[]");
    if (!Array.isArray(arr)) return [emptyFact()];
    const rows = arr.map((r) => ({ l: { hi: r?.l?.hi || "", en: r?.l?.en || "" }, v: { hi: r?.v?.hi || "", en: r?.v?.en || "" } }));
    return rows.length ? rows : [emptyFact()];
  } catch {
    return [emptyFact()];
  }
}

export function FactsField({ name, initialValue }) {
  const [rows, setRows] = useState(() => readFacts(initialValue));

  function setCell(i, part, lang, value) {
    setRows((all) => all.map((row, n) => (n === i ? { ...row, [part]: { ...row[part], [lang]: value } } : row)));
  }

  return (
    <div className="admin-repeat">
      {rows.map((row, i) => (
        <div className="admin-repeat__row admin-repeat__row--facts" key={i}>
          <label>
            Label (Hindi)
            <input maxLength={300} value={row.l.hi} onChange={(e) => setCell(i, "l", "hi", e.target.value)} placeholder="शिक्षा" />
            <Counter value={row.l.hi} max={300} />
          </label>
          <label>
            Label (English)
            <input maxLength={300} value={row.l.en} onChange={(e) => setCell(i, "l", "en", e.target.value)} placeholder="Education" />
            <Counter value={row.l.en} max={300} />
          </label>
          <label>
            Value (Hindi)
            <input maxLength={500} value={row.v.hi} onChange={(e) => setCell(i, "v", "hi", e.target.value)} />
            <Counter value={row.v.hi} max={500} />
          </label>
          <label>
            Value (English)
            <input maxLength={500} value={row.v.en} onChange={(e) => setCell(i, "v", "en", e.target.value)} />
            <Counter value={row.v.en} max={500} />
          </label>
          <button
            type="button"
            className="admin-btn admin-btn--small"
            onClick={() => setRows((all) => (all.length === 1 ? [emptyFact()] : all.filter((_, n) => n !== i)))}
          >
            Remove
          </button>
        </div>
      ))}
      <div>
        <button type="button" className="admin-btn" onClick={() => setRows((all) => [...all, emptyFact()])}>
          + Add fact
        </button>
      </div>
      <span className="admin-help admin-help--limit">Max 40 facts *</span>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
    </div>
  );
}

// ---------- gallery ----------

const emptyPhoto = () => ({ src: "", caption: { hi: "", en: "" } });

function readGallery(value) {
  try {
    const arr = JSON.parse(value || "[]");
    if (!Array.isArray(arr)) return [];
    return arr.map((r) => ({ src: r?.src || "", caption: { hi: r?.caption?.hi || "", en: r?.caption?.en || "" } }));
  } catch {
    return [];
  }
}

export function GalleryField({ name, initialValue, csrf }) {
  const [rows, setRows] = useState(() => readGallery(initialValue));
  const [busy, setBusy] = useState(-1);
  const [error, setError] = useState("");

  function setRow(i, patch) {
    setRows((all) => all.map((row, n) => (n === i ? { ...row, ...patch } : row)));
  }

  function setCaption(i, lang, value) {
    setRows((all) => all.map((row, n) => (n === i ? { ...row, caption: { ...row.caption, [lang]: value } } : row)));
  }

  async function onPick(i, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(i);
    setError("");
    try {
      const data = await uploadFile(file, csrf);
      setRow(i, { src: data.url || "" });
    } catch (e) {
      setError(uploadError(e.message));
    } finally {
      setBusy(-1);
    }
  }

  return (
    <div className="admin-repeat">
      {rows.map((row, i) => (
        <div className="admin-repeat__row admin-repeat__row--gallery" key={i}>
          <div className="admin-gallery__photo">
            {row.src ? <img src={row.src} alt="" className="admin-upload__thumb" /> : <span className="admin-muted">No photo</span>}
            <label className={`admin-btn admin-btn--small${busy === i ? " is-busy" : ""}`}>
              {busy === i ? "Uploading…" : row.src ? "Replace" : "Upload"}
              <input type="file" accept="image/*" onChange={(e) => onPick(i, e)} disabled={busy === i} hidden />
            </label>
            {row.src ? (
              <button type="button" className="admin-btn admin-btn--small" onClick={() => setRow(i, { src: "" })}>
                Remove photo
              </button>
            ) : null}
          </div>
          <label>
            Caption (Hindi)
            <input maxLength={500} value={row.caption.hi} onChange={(e) => setCaption(i, "hi", e.target.value)} />
            <Counter value={row.caption.hi} max={500} />
          </label>
          <label>
            Caption (English)
            <input maxLength={500} value={row.caption.en} onChange={(e) => setCaption(i, "en", e.target.value)} />
            <Counter value={row.caption.en} max={500} />
          </label>
          <button
            type="button"
            className="admin-btn admin-btn--small"
            onClick={() => setRows((all) => all.filter((_, n) => n !== i))}
          >
            Remove row
          </button>
        </div>
      ))}
      <div>
        <button type="button" className="admin-btn" onClick={() => setRows((all) => [...all, emptyPhoto()])}>
          + Add photo
        </button>
      </div>
      <span className="admin-help admin-help--limit">
        Max 40 photos * · each photo Max 10 MB *
      </span>
      {error ? <span className="admin-help admin-help--error">{error}</span> : null}
      <input type="hidden" name={name} value={JSON.stringify(rows.filter((r) => r.src))} />
    </div>
  );
}

// ---------- profile sections ----------

const emptySection = () => ({
  kind: "paras",
  tab: { hi: "", en: "" },
  title: { hi: "", en: "" },
  label: { hi: "", en: "" },
  hiText: "",
  enText: "",
});

function joinText(list, kind) {
  if (!Array.isArray(list)) return "";
  return list.join(kind === "list" ? "\n" : "\n\n");
}

function splitText(text, kind) {
  if (kind === "list") {
    return String(text || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return String(text || "")
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function readProfile(value) {
  try {
    const arr = JSON.parse(value || "[]");
    if (!Array.isArray(arr)) return [emptySection()];
    const rows = arr.map((b) => ({
      kind: b?.kind || "paras",
      tab: { hi: b?.tab?.hi || "", en: b?.tab?.en || "" },
      title: { hi: b?.title?.hi || "", en: b?.title?.en || "" },
      label: { hi: b?.label?.hi || "", en: b?.label?.en || "" },
      hiText: joinText(b?.hi, b?.kind),
      enText: joinText(b?.en, b?.kind),
    }));
    return rows.length ? rows : [emptySection()];
  } catch {
    return [emptySection()];
  }
}

function profileJson(rows) {
  const out = [];
  for (const row of rows) {
    const hi = splitText(row.hiText, row.kind);
    const en = splitText(row.enText, row.kind);
    if (!hi.length && !en.length) continue;
    const title = {
      hi: row.title.hi || "प्रोफ़ाइल",
      en: row.title.en || "Profile",
    };
    const block = { kind: row.kind, title, hi, en };
    if (row.tab?.hi || row.tab?.en) block.tab = row.tab;
    if (row.kind === "quote" && (row.label.hi || row.label.en)) block.label = row.label;
    out.push(block);
  }
  return JSON.stringify(out);
}

export function ProfileField({ name, initialValue }) {
  const [rows, setRows] = useState(() => readProfile(initialValue));

  function patch(i, key, value) {
    setRows((all) => all.map((row, n) => (n === i ? { ...row, [key]: value } : row)));
  }

  function patchBi(i, key, lang, value) {
    setRows((all) => all.map((row, n) => (n === i ? { ...row, [key]: { ...row[key], [lang]: value } } : row)));
  }

  return (
    <div className="admin-repeat">
      <span className="admin-help">
        The first section is the main profile. Use “+ Add section” only when you need a new
        heading or tab.
      </span>
      {rows.map((row, i) => {
        const named =
          rows.length > 1 ||
          (row.title.hi && row.title.hi !== "प्रोफ़ाइल") ||
          (row.title.en && row.title.en !== "Profile");
        return (
        <div className="admin-repeat__row admin-repeat__row--profile" key={i}>
          <div className="admin-repeat__head">
            <strong>Section {i + 1}</strong>
            <button
              type="button"
              className="admin-btn admin-btn--small"
              onClick={() => setRows((all) => (all.length === 1 ? [emptySection()] : all.filter((_, n) => n !== i)))}
            >
              Remove section
            </button>
          </div>

          {named ? (
            <div className="admin-row">
              <label>
                Section name (Hindi) — optional
                <input
                  maxLength={300}
                  value={row.title.hi}
                  placeholder="प्रोफ़ाइल"
                  onChange={(e) => patchBi(i, "title", "hi", e.target.value)}
                />
                <Counter value={row.title.hi} max={300} />
              </label>
              <label>
                Section name (English) — optional
                <input
                  maxLength={300}
                  value={row.title.en}
                  placeholder="Profile"
                  onChange={(e) => patchBi(i, "title", "en", e.target.value)}
                />
                <Counter value={row.title.en} max={300} />
              </label>
            </div>
          ) : null}

          <div className="admin-row">
            <label>
              How should it look?
              <select value={row.kind} onChange={(e) => patch(i, "kind", e.target.value)}>
                <option value="paras">Normal paragraphs</option>
                <option value="list">Numbered list</option>
                <option value="quote">Highlighted quote</option>
              </select>
            </label>
          </div>

          {row.kind === "quote" ? (
            <div className="admin-row">
              <label>
                Quote attribution (Hindi)
                <input maxLength={500} value={row.label.hi} onChange={(e) => patchBi(i, "label", "hi", e.target.value)} />
                <Counter value={row.label.hi} max={500} />
              </label>
              <label>
                Quote attribution (English)
                <input maxLength={500} value={row.label.en} onChange={(e) => patchBi(i, "label", "en", e.target.value)} />
                <Counter value={row.label.en} max={500} />
              </label>
            </div>
          ) : null}

          <div className="admin-row">
            <label>
              {row.kind === "list" ? "Items (Hindi, one per line)" : "Text (Hindi)"}
              <textarea
                maxLength={20000}
                value={row.hiText}
                onChange={(e) => patch(i, "hiText", e.target.value)}
                placeholder={row.kind === "list" ? "One item per line" : "Leave a blank line between paragraphs"}
              />
              <Counter value={row.hiText} max={20000} />
            </label>
            <label>
              {row.kind === "list" ? "Items (English, one per line)" : "Text (English)"}
              <textarea
                maxLength={20000}
                value={row.enText}
                onChange={(e) => patch(i, "enText", e.target.value)}
                placeholder={row.kind === "list" ? "One item per line" : "Leave a blank line between paragraphs"}
              />
              <Counter value={row.enText} max={20000} />
            </label>
          </div>
        </div>
        );
      })}
      <div>
        <button type="button" className="admin-btn" onClick={() => setRows((all) => [...all, emptySection()])}>
          + Add section
        </button>
      </div>
      <span className="admin-help admin-help--limit">Max 30 sections * · each text Max 20,000 characters *</span>
      <input type="hidden" name={name} value={profileJson(rows)} />
    </div>
  );
}

// ---------- delete confirmation ----------

export function DeleteButton({ children = "Delete", className = "admin-btn admin-btn--danger" }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm("Delete permanently? This cannot be undone.")) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
