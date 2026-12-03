// Admin entity registry: one config drives lists, forms, validation, save and delete.
//
// SECURITY: table/column identifiers are taken only from this file. Request input is
// always bound as SQL parameters, never interpolated.
//
// Field types:
//   text | textarea | date | number | checkbox | select | json
//   bilingual-text | bilingual-textarea | bilingual-paras
//
// Bilingual values are stored as JSON text: {"hi":"...","en":"..."}.
// Paragraph values are stored as JSON text: {"hi":["p1","p2"],"en":["p1","p2"]}.

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

const STATUS = {
  name: "status",
  label: "Status",
  type: "select",
  options: ["draft", "published", "archived"],
  default: "draft",
};

const ORD = { name: "ord", label: "Order", type: "number", default: 0 };

function categoryField(table, label = "Category") {
  return { name: "category", label, type: "select", optionsFrom: table };
}

export const ENTITIES = {
  stories: {
    label: "Stories",
    table: "stories",
    pk: "id",
    idFrom: "slug",
    order: "ord ASC, date DESC",
    search: ["slug", "title"],
    list: ["title", "slug", "status", "date", "category", "featured"],
    timestamps: true,
    fields: [
      { name: "slug", label: "Slug", type: "text", required: true, help: "URL: /stories/<slug>. Lowercase, hyphens only." },
      { ...STATUS, default: "published" },
      { name: "date", label: "Date", type: "date" },
      categoryField("story_categories"),
      { name: "author_id", label: "Author", type: "select", optionsFrom: "story_authors" },
      { name: "image", label: "Image URL", type: "text", help: "Use /images/... or an uploaded /api/media/... URL." },
      { name: "position", label: "Image position", type: "text", help: "e.g. 50% 40%" },
      { name: "read_mins", label: "Read minutes", type: "number" },
      { name: "featured", label: "Featured", type: "checkbox" },
      ORD,
      { name: "title", label: "Title", type: "bilingual-text", required: true },
      { name: "excerpt", label: "Excerpt", type: "bilingual-textarea" },
      { name: "quote", label: "Quote", type: "bilingual-textarea" },
      { name: "body", label: "Body paragraphs", type: "bilingual-paras", help: "Separate paragraphs with a blank line." },
      { name: "seo", label: "SEO overrides (JSON)", type: "json" },
    ],
  },

  story_categories: {
    label: "Story categories",
    table: "story_categories",
    pk: "id",
    order: "ord ASC",
    search: ["id", "name"],
    list: ["id", "name", "ord", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true, help: "Short key, e.g. constitution." },
      { name: "image", label: "Image URL", type: "text" },
      { name: "position", label: "Image position", type: "text" },
      { name: "name", label: "Name", type: "bilingual-text", required: true },
      { name: "blurb", label: "Blurb", type: "bilingual-textarea" },
      ORD,
      STATUS,
    ],
  },

  story_authors: {
    label: "Story authors",
    table: "story_authors",
    pk: "id",
    order: "ord ASC",
    search: ["id", "name"],
    list: ["id", "name", "role", "ord", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true, help: "Short key, e.g. aarti." },
      { name: "photo", label: "Photo URL", type: "text" },
      { name: "name", label: "Name", type: "bilingual-text", required: true },
      { name: "role", label: "Role", type: "bilingual-text" },
      { name: "text", label: "Bio", type: "bilingual-textarea" },
      ORD,
      STATUS,
    ],
  },

  people: {
    label: "People (/about)",
    table: "people",
    pk: "id",
    idFrom: "slug",
    order: "ord ASC",
    search: ["slug", "name"],
    list: ["name", "slug", "role", "ord", "status"],
    fields: [
      { name: "slug", label: "Slug", type: "text", required: true, help: "URL: /about/<slug>." },
      { name: "photo", label: "Photo URL", type: "text" },
      { name: "position", label: "Photo position", type: "text" },
      { name: "name", label: "Name", type: "bilingual-text", required: true },
      { name: "role", label: "Role", type: "bilingual-text" },
      { name: "short", label: "Short intro", type: "bilingual-textarea" },
      { name: "facts", label: "Facts (JSON array)", type: "json", help: '[{"l":{"hi":"","en":""},"v":{"hi":"","en":""}}]' },
      { name: "blocks", label: "Profile blocks (JSON array)", type: "json", help: "See existing seed data for shape." },
      ORD,
      STATUS,
      { name: "seo", label: "SEO overrides (JSON)", type: "json" },
    ],
  },

  initiatives: {
    label: "Initiatives",
    table: "initiatives",
    pk: "id",
    idFrom: "slug",
    order: "ord ASC",
    search: ["slug", "title"],
    list: ["title", "slug", "category", "year", "status"],
    timestamps: true,
    fields: [
      { name: "slug", label: "Slug", type: "text", required: true, help: "URL: /initiatives/<slug>." },
      STATUS,
      categoryField("initiative_categories"),
      { name: "year", label: "Year", type: "number" },
      { name: "image", label: "Image URL", type: "text" },
      { name: "position", label: "Image position", type: "text" },
      { name: "title", label: "Title", type: "bilingual-text", required: true },
      { name: "excerpt", label: "Excerpt", type: "bilingual-textarea" },
      { name: "body", label: "Body paragraphs", type: "bilingual-paras", help: "Separate paragraphs with a blank line." },
      { name: "facts", label: "Facts (JSON array)", type: "json", help: '[{"l":{"hi":"","en":""},"v":{"hi":"","en":""}}]' },
      { name: "document", label: "Document (JSON)", type: "json" },
      { name: "gallery", label: "Gallery (JSON array)", type: "json" },
      ORD,
      { name: "seo", label: "SEO overrides (JSON)", type: "json" },
    ],
  },

  initiative_categories: {
    label: "Initiative categories",
    table: "initiative_categories",
    pk: "id",
    order: "ord ASC",
    search: ["id", "name"],
    list: ["id", "name", "ord", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true },
      { name: "name", label: "Name", type: "bilingual-text", required: true },
      { name: "blurb", label: "Blurb", type: "bilingual-textarea" },
      ORD,
      STATUS,
    ],
  },

  issues: {
    label: "Magazine issues",
    table: "issues",
    pk: "id",
    order: "ord ASC",
    search: ["id", "title"],
    list: ["id", "title", "year", "period", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true, help: "e.g. 2015-q3" },
      STATUS,
      { name: "cover", label: "Cover URL", type: "text" },
      { name: "pdf", label: "PDF URL", type: "text", help: "Upload a PDF in Media, then paste its URL." },
      { name: "title", label: "Title", type: "bilingual-text", required: true },
      { name: "period", label: "Period", type: "bilingual-text" },
      { name: "year", label: "Year", type: "number" },
      { name: "volume", label: "Volume", type: "number" },
      { name: "number", label: "Issue number", type: "number" },
      { name: "pages", label: "Pages", type: "number" },
      { name: "text", label: "Description", type: "bilingual-textarea" },
      ORD,
      { name: "seo", label: "SEO overrides (JSON)", type: "json" },
    ],
  },

  pathshaala_categories: {
    label: "Pathshaala categories",
    table: "pathshaala_categories",
    pk: "id",
    order: "ord ASC",
    search: ["id", "name"],
    list: ["id", "name", "ord", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true },
      { name: "name", label: "Name", type: "bilingual-text", required: true },
      { name: "blurb", label: "Blurb", type: "bilingual-textarea" },
      ORD,
      STATUS,
    ],
  },

  pathshaala_videos: {
    label: "Pathshaala videos",
    table: "pathshaala_videos",
    pk: "id",
    order: "ord ASC",
    search: ["id", "title", "youtube_id"],
    list: ["title", "id", "category", "minutes", "status"],
    fields: [
      { name: "id", label: "ID", type: "text", required: true, createOnly: true },
      STATUS,
      categoryField("pathshaala_categories"),
      { name: "youtube_id", label: "YouTube ID/URL", type: "text", required: true, help: "Video ID or full YouTube URL." },
      ORD,
      { name: "minutes", label: "Minutes", type: "number" },
      { name: "title", label: "Title", type: "bilingual-text", required: true },
      { name: "description", label: "Description", type: "bilingual-textarea" },
      { name: "level", label: "Level", type: "bilingual-text" },
    ],
  },

  settings: {
    label: "Site settings",
    table: "site_settings",
    pk: "key",
    order: "key ASC",
    search: ["key"],
    list: ["key", "value"],
    fields: [
      { name: "key", label: "Key", type: "text", required: true, createOnly: true, help: "e.g. site, content.hi, issueMeta" },
      { name: "value", label: "Value (JSON)", type: "json", required: true },
    ],
  },

  media: {
    label: "Media",
    table: "media",
    pk: "id",
    order: "created_at DESC",
    search: ["filename", "r2_key", "title"],
    list: ["filename", "kind", "bytes", "url", "created_at"],
    readOnly: true,
  },

  subscribers: {
    label: "Subscribers",
    table: "subscribers",
    pk: "id",
    order: "created_at DESC",
    search: ["name", "email", "phone"],
    list: ["name", "email", "phone", "source", "created_at"],
    readOnly: true,
  },

  enquiries: {
    label: "Enquiries",
    table: "enquiries",
    pk: "id",
    order: "created_at DESC",
    search: ["name", "email", "phone", "message"],
    list: ["created_at", "type", "name", "email", "phone", "message", "read"],
    readOnly: true,
  },

  audit: {
    label: "Audit log",
    table: "audit_log",
    pk: "id",
    order: "created_at DESC",
    search: ["admin", "action", "entity"],
    list: ["created_at", "admin", "action", "entity", "entity_id", "diff"],
    readOnly: true,
  },
};

export function getEntity(name) {
  return Object.prototype.hasOwnProperty.call(ENTITIES, name) ? ENTITIES[name] : null;
}

export function entityList() {
  return Object.entries(ENTITIES).map(([key, cfg]) => ({ key, ...cfg }));
}

export function fieldByName(cfg, name) {
  return (cfg.fields || []).find((f) => f.name === name) || null;
}

export function defaultsFor(cfg) {
  const out = {};
  for (const f of cfg.fields || []) {
    if (f.default !== undefined) out[f.name] = f.default;
  }
  return out;
}

// ---------- parsing / validation ----------

function raw(form, name) {
  const v = form.get(name);
  return v == null ? "" : String(v);
}

function cap(value, max, label) {
  if (value != null && String(value).length > max) {
    throw new ValidationError(`${label} is too long (max ${max} characters).`);
  }
  return value;
}

function splitParas(text) {
  return String(text || "")
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeYoutubeId(value) {
  const s = String(value || "").trim();
  if (!s) return null;
  try {
    if (s.startsWith("http://") || s.startsWith("https://")) {
      const url = new URL(s);
      if (url.hostname.includes("youtu.be")) {
        const id = url.pathname.split("/").filter(Boolean)[0];
        return id || null;
      }
      const v = url.searchParams.get("v");
      if (v) return v;
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "embed" || parts[0] === "shorts") return parts[1] || null;
      return null;
    }
  } catch {
    return null;
  }
  return s;
}

function parseField(f, form, isNew) {
  const label = f.label || f.name;
  const value = raw(form, f.name);

  if (f.type === "checkbox") return form.get(f.name) ? 1 : 0;

  if (f.type === "number") {
    if (!value) return f.default !== undefined ? f.default : null;
    const n = Number(value);
    if (!Number.isFinite(n)) throw new ValidationError(`${label} must be a number.`);
    return n;
  }

  if (f.type === "select") {
    if (!value) return f.default !== undefined ? f.default : null;
    if (Array.isArray(f.options) && !f.options.includes(value)) {
      throw new ValidationError(`${label} has an invalid value.`);
    }
    return cap(value, 200, label);
  }

  if (f.type === "json") {
    if (!value) return null;
    if (value.length > 500000) throw new ValidationError(`${label} is too large.`);
    try {
      JSON.parse(value);
    } catch {
      throw new ValidationError(`${label} is not valid JSON.`);
    }
    return value;
  }

  if (f.type === "bilingual-text" || f.type === "bilingual-textarea" || f.type === "bilingual-paras") {
    const hiRaw = raw(form, `${f.name}.hi`).trim();
    const enRaw = raw(form, `${f.name}.en`).trim();
    if (!hiRaw && !enRaw) return null;
    if (f.type === "bilingual-paras") {
      const obj = { hi: splitParas(hiRaw), en: splitParas(enRaw) };
      if (JSON.stringify(obj).length > 500000) throw new ValidationError(`${label} is too large.`);
      return JSON.stringify(obj);
    }
    return JSON.stringify({ hi: hiRaw, en: enRaw });
  }

  // text / textarea / date / fallback
  if (!value) return null;
  const max = f.type === "textarea" ? 50000 : 2000;
  return cap(value, max, label);
}

function isRequiredMissing(f, parsed) {
  if (!f.required) return false;
  if (parsed == null || parsed === "" || parsed === 0) {
    // `0` is valid for numbers; only treat null/empty as missing here.
    if (!(f.type === "number" && parsed === 0)) return true;
  }
  if (f.type.startsWith("bilingual")) {
    try {
      const o = JSON.parse(parsed);
      return !(o?.hi?.length || o?.en?.length);
    } catch {
      return true;
    }
  }
  return false;
}

export function parseEntityForm(cfg, form) {
  if (!cfg || cfg.readOnly) throw new ValidationError("This entity is read-only.");

  const rawId = String(form.get("_id") ?? "").trim();
  const isNew = !rawId;
  const data = {};

  for (const f of cfg.fields || []) {
    if (f.createOnly && !isNew) continue;
    const parsed = parseField(f, form, isNew);
    if (isRequiredMissing(f, parsed)) {
      throw new ValidationError(`${f.label || f.name} is required.`);
    }
    data[f.name] = parsed;
  }

  // Slug validation / normalisation.
  const slugField = (cfg.fields || []).find((f) => f.name === "slug");
  if (slugField && data.slug) {
    data.slug = String(data.slug)
      .toLowerCase()
      .trim()
      .replace(/['"]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) {
      throw new ValidationError("Slug must use lowercase letters, numbers and hyphens.");
    }
  }

  // YouTube ID normalisation.
  if (Object.prototype.hasOwnProperty.call(data, "youtube_id") && data.youtube_id) {
    data.youtube_id = normalizeYoutubeId(data.youtube_id);
    if (!data.youtube_id || !/^[A-Za-z0-9_-]{6,20}$/.test(data.youtube_id)) {
      throw new ValidationError("YouTube ID/URL is invalid.");
    }
  }

  let id = rawId;
  if (isNew) {
    if (cfg.idFrom && data[cfg.idFrom]) id = data[cfg.idFrom];
    else if (Object.prototype.hasOwnProperty.call(data, cfg.pk) && data[cfg.pk]) id = data[cfg.pk];
    else if (cfg.pk === "id") id = `row_${crypto.randomUUID().slice(0, 8)}`;
    else throw new ValidationError(`${cfg.pk} is required.`);
  }

  return { id: String(id), data, isNew };
}

// ---------- display ----------

function tryJson(value) {
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (!s || (s[0] !== "{" && s[0] !== "[")) return null;
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function displayCell(cfg, row, column, lang = "en") {
  const value = row?.[column];
  if (value == null || value === "") return "—";
  const field = fieldByName(cfg, column);

  if (field?.type === "checkbox" || column === "featured" || column === "read") {
    return value ? "Yes" : "No";
  }

  const parsed = tryJson(value);
  if (parsed) {
    if (Array.isArray(parsed)) return `[${parsed.length} items]`;
    if (typeof parsed === "object") {
      const label = parsed[lang] ?? parsed.en ?? parsed.hi;
      if (typeof label === "string" && label) return label;
      return "{…}";
    }
  }

  if (field?.type === "json") return String(value).slice(0, 120) + (String(value).length > 120 ? "…" : "");

  const s = String(value);
  return s.length > 120 ? `${s.slice(0, 120)}…` : s;
}
