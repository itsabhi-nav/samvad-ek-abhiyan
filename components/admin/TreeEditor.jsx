"use client";

import { useMemo, useState } from "react";
import { Counter } from "./LimitedFields";

const MAX_TEXT = 5000;
const MAX_LONG = 20000;

const KEY_LABELS = {
  meta: "Page title & description",
  brand: "Brand name",
  nav: "Main menu",
  ui: "Interface labels",
  ui2: "Story page labels",
  hero: "Home hero",
  hero2: "Home hero (alternate)",
  heroFacts: "Home hero facts",
  focus: "Focus areas",
  focusShow: "Focus showcase",
  peopleHome: "People section",
  workHome: "Work section",
  archive: "Archive section",
  subscribeBand: "Subscribe band",
  form: "Forms",
  about: "About page",
  founder: "Founder",
  people: "People cards",
  journey: "Journey timeline",
  work: "Work cards",
  newsletter: "Newsletter",
  issues: "Magazine issues",
  updates: "Updates",
  gallery: "Photo gallery",
  contact: "Contact page",
  contact2: "Contact extra text",
  footer: "Footer",
  footer2: "Footer extra",
  statement: "Statement",
  ticker: "Ticker",
  latest: "Latest",
  quarterly: "Quarterly",
  topics: "Topics",
  cta: "Call to action",
  storiesPage: "Stories page",
  magazinePage: "Magazine page",
  standard: "Editorial standards",
  lang: "Language",
  nudge: "Subscribe nudge",
  advertise: "Advertise page",
  initiativesPage: "Initiatives page",
  pathshaalaPage: "Pathshaala page",
  title: "Title",
  sub: "Subtitle",
  description: "Description",
  name: "Name",
  label: "Label",
  href: "Link",
  text: "Text",
  note: "Note",
  cta1: "Button 1",
  cta2: "Button 2",
  button: "Button",
  items: "Items",
  points: "Points",
  tabs: "Tabs",
  cover: "Cover",
  pdf: "PDF",
  year: "Year",
  volume: "Volume",
  number: "Number",
  pages: "Pages",
  period: "Period",
  role: "Role",
  photo: "Photo",
  image: "Photo",
  caption: "Caption",
  id: "ID",
  v: "Value",
  l: "Label",
  q: "Quarter",
  n: "Number",
  page: "Page",
  tag: "Tag",
  count: "Count",
  empty: "Empty text",
  search: "Search text",
  all: "All",
  read: "Read",
  minutes: "Minutes",
  lessons: "Lessons",
  play: "Play",
  top: "Top",
};

function labelFor(key) {  if (KEY_LABELS[key]) return KEY_LABELS[key];
  if (/^\d{4}-q[1-4]$/i.test(key)) {
    return key.replace(/-q/i, " · Quarter ");
  }
  return String(key)
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function safeParse(text, fallback) {
  try {
    const value = JSON.parse(text);
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function setIn(node, path, value) {
  if (!path.length) return value;
  const [head, ...rest] = path;
  if (Array.isArray(node)) {
    const copy = node.slice();
    copy[head] = setIn(node[head], rest, value);
    return copy;
  }
  return { ...(node || {}), [head]: setIn(node?.[head], rest, value) };
}

function removeIn(node, path) {
  if (!path.length) return node;
  const [head, ...rest] = path;
  if (Array.isArray(node)) {
    if (rest.length) {
      const copy = node.slice();
      copy[head] = removeIn(node[head], rest);
      return copy;
    }
    return node.filter((_, i) => i !== head);
  }
  if (rest.length) {
    return { ...node, [head]: removeIn(node[head], rest) };
  }
  const copy = { ...node };
  delete copy[head];
  return copy;
}

function emptyLike(value) {
  if (typeof value === "string") return "";
  if (typeof value === "number") return 0;
  if (typeof value === "boolean") return false;
  if (Array.isArray(value)) return [];
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = emptyLike(v);
    return out;
  }
  return "";
}

function summarize(value, index) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of ["title", "name", "label", "text", "sub", "href"]) {
      const v = value[key];
      if (typeof v === "string" && v.trim()) return v.length > 60 ? `${v.slice(0, 60)}…` : v;
    }
  }
  return `Item ${index + 1}`;
}

function isLongText(value) {
  return typeof value === "string" && (value.length > 90 || value.includes("\n"));
}

const MEDIA_KEYS = new Set(["image", "photo", "src", "cover", "pdf", "img"]);

async function uploadFile(file, csrf) {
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

function MediaValue({ label, value, onChange, csrf }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isPdf = /\.pdf(\?|$)/i.test(value || "");

  async function onPick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const data = await uploadFile(file, csrf);
      onChange(data.url || "");
    } catch (e) {
      setError(
        e.message === "r2"
          ? "File storage is not ready yet."
          : "Upload failed. Use a JPG, PNG, WebP, GIF or PDF under the size limit."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-tree__field">
      <span>{label}</span>
      <div className="admin-upload">
        {value ? (
          <div className="admin-upload__preview">
            {isPdf ? (
              <a className="admin-btn" href={value} target="_blank" rel="noreferrer">
                Open PDF
              </a>
            ) : (
              <img src={value} alt="" />
            )}
            <button type="button" className="admin-btn" onClick={() => onChange("")}>
              Remove
            </button>
          </div>
        ) : (
          <span className="admin-muted">No file yet.</span>
        )}
        <label className={`admin-upload__pick${busy ? " is-busy" : ""}`}>
          <span>{busy ? "Uploading…" : value ? "Replace file" : "Choose file"}</span>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={onPick}
            disabled={busy}
          />
        </label>
        <span className="admin-help admin-help--limit">
          Photo: Max 10 MB * · PDF: Max 25 MB *
        </span>
        {error ? <span className="admin-help admin-help--error">{error}</span> : null}
      </div>
    </div>
  );
}

function TextBox({ value, onChange, max }) {
  const long = isLongText(value);
  return (
    <span className="admin-limited">
      {long ? (
        <textarea
          value={value}
          maxLength={max}
          rows={3}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      )}
      <Counter value={value} max={max} />
    </span>
  );
}

function Node({ label, keyName, value, path, update, remove, depth, omit = [], csrf }) {
  if (value == null) {
    return (
      <label className="admin-tree__field">
        {label}
        <span className="admin-muted">Empty</span>
      </label>
    );
  }

  if (typeof value === "string") {
    if (csrf && MEDIA_KEYS.has(keyName)) {
      return (
        <MediaValue
          label={label}
          value={value}
          csrf={csrf}
          onChange={(next) => update(path, next)}
        />
      );
    }
    return (
      <label className="admin-tree__field">
        {label}
        <TextBox
          value={value}
          max={value.length > 500 ? MAX_LONG : MAX_TEXT}
          onChange={(next) => update(path, next)}
        />
      </label>
    );
  }

  if (typeof value === "number") {
    return (
      <label className="admin-tree__field admin-tree__field--short">
        {label}
        <input
          type="number"
          value={value}
          onChange={(e) => update(path, Number(e.target.value))}
        />
      </label>
    );
  }

  if (typeof value === "boolean") {
    return (
      <label className="admin-check admin-tree__field">
        <input type="checkbox" checked={value} onChange={(e) => update(path, e.target.checked)} />
        <span>{label}</span>
      </label>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div className="admin-tree__group">
        <div className="admin-tree__group-head">
          <span>{label}</span>
          <button
            type="button"
            className="admin-btn admin-btn--small"
            onClick={() => update(path, [...value, value.length ? emptyLike(value[0]) : ""])}
          >
            + Add
          </button>
        </div>
        {value.length ? (
          value.map((item, i) => (
            <div className="admin-tree__item" key={i}>
              <div className="admin-tree__item-head">
                <strong>{summarize(item, i)}</strong>
                <button
                  type="button"
                  className="admin-btn admin-btn--small admin-btn--danger"
                  onClick={() => remove([...path, i])}
                >
                  Remove
                </button>
              </div>
              <Node
                label={typeof item === "object" ? "Fields" : `Item ${i + 1}`}
                keyName={typeof item === "object" ? null : keyName}
                value={item}
                path={[...path, i]}
                update={update}
                remove={remove}
                depth={depth + 1}
                omit={omit}
                csrf={csrf}
              />
            </div>
          ))
        ) : (
          <span className="admin-muted">Nothing added yet.</span>
        )}
      </div>
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);
    return (
      <details className="admin-tree__group">
        <summary className="admin-tree__group-head">
          <span>{label}</span>
          <span className="admin-muted">{entries.length} items</span>
        </summary>
        {entries
          .filter(([key]) => !omit.includes(key))
          .map(([key, child]) => (
            <Node
              key={key}
              label={labelFor(key)}
              keyName={key}
              value={child}
              path={[...path, key]}
              update={update}
              remove={remove}
              depth={depth + 1}
              omit={omit}
              csrf={csrf}
            />
          ))}
      </details>
    );
  }

  return null;
}

export default function TreeEditor({ name, initialValue, rootLabel = "Text", omit = [], csrf = "" }) {
  const fallback = useMemo(() => ({ hi: "", en: "" }), []);
  const [data, setData] = useState(() => safeParse(initialValue, fallback));

  function update(path, value) {
    setData((current) => setIn(current, path, value));
  }

  function remove(path) {
    setData((current) => removeIn(current, path));
  }

  return (
    <div className="admin-tree">
      <input type="hidden" name={name} value={JSON.stringify(data)} />
      <Node
        label={rootLabel}
        value={data}
        path={[]}
        update={update}
        remove={remove}
        depth={0}
        omit={omit}
        csrf={csrf}
      />
    </div>
  );
}
