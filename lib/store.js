// Public data adapter: Cloudflare D1 first, static `lib/*.js` fallback.
//
// Rules:
// - DB missing or query throws -> static data (site never breaks).
// - DB present and a requested slug is missing -> return null (page 404s; deleted
//   content must not come back from the static fallback).
// - Return the same shapes as the static modules (bilingual objects, not localized),
//   because the existing components expect `{hi,en}`.

import { getDB } from "./cf.js";
import { j } from "./db.js";
import {
  stories as staticStories,
  categories as staticStoryCategories,
  getStory as staticGetStory,
} from "./stories.js";
import {
  people as staticPeople,
  getPerson as staticGetPerson,
} from "./people.js";
import {
  initiatives as staticInitiatives,
  initiativeCategories as staticInitiativeCategories,
  getInitiative as staticGetInitiative,
} from "./initiatives.js";
import {
  pathshaalaCategories as staticPathCategories,
  pathshaalaVideos as staticPathVideos,
} from "./pathshaala.js";
import { getAuthor as staticGetAuthor } from "./authors.js";
import {
  content as staticContent,
  site as staticSite,
  issueMeta as staticIssueMeta,
  archiveYears as staticArchiveYears,
  issuePreviews as staticIssuePreviews,
} from "./content.js";

const warned = new Set();
function warnOnce(scope, message) {
  if (warned.has(scope)) return;
  warned.add(scope);
  console.warn(`[store] ${scope} fallback: ${message}`);
}

async function dbOrNull() {
  try {
    return await getDB();
  } catch {
    return null;
  }
}

function pick(value, lang, fallback = "") {
  const o = j(value, {});
  return o?.[lang] ?? o?.en ?? o?.hi ?? fallback;
}

function rowToStory(r) {
  return {
    slug: r.slug,
    date: r.date,
    category: r.category,
    authorId: r.author_id,
    image: r.image,
    position: r.position,
    readMins: r.read_mins,
    featured: !!r.featured,
    title: j(r.title, { hi: "", en: "" }),
    excerpt: j(r.excerpt, { hi: "", en: "" }),
    quote: j(r.quote, { hi: "", en: "" }),
    body: j(r.body, { hi: [], en: [] }),
    seo: j(r.seo, {}),
  };
}

function rowToStoryCategory(r) {
  return {
    id: r.id,
    image: r.image,
    position: r.position,
    name: j(r.name, { hi: "", en: "" }),
    blurb: j(r.blurb, { hi: "", en: "" }),
  };
}

export function rowToStoryAuthor(r) {
  return {
    id: r.id,
    photo: r.photo,
    name: j(r.name, { hi: "", en: "" }),
    role: j(r.role, { hi: "", en: "" }),
    text: j(r.text, { hi: "", en: "" }),
  };
}

function rowToPerson(r) {
  return {
    slug: r.slug,
    photo: r.photo,
    position: r.position,
    name: j(r.name, { hi: "", en: "" }),
    role: j(r.role, { hi: "", en: "" }),
    short: j(r.short, { hi: "", en: "" }),
    facts: j(r.facts, []),
    blocks: j(r.blocks, []),
    seo: j(r.seo, {}),
  };
}

function rowToInitiative(r) {
  return {
    slug: r.slug,
    category: r.category,
    year: r.year,
    image: r.image,
    position: r.position,
    title: j(r.title, { hi: "", en: "" }),
    excerpt: j(r.excerpt, { hi: "", en: "" }),
    body: j(r.body, { hi: [], en: [] }),
    facts: j(r.facts, []),
    document: j(r.document, null),
    gallery: j(r.gallery, []),
    seo: j(r.seo, {}),
  };
}

function rowToInitiativeCategory(r) {
  return {
    id: r.id,
    name: j(r.name, { hi: "", en: "" }),
    blurb: j(r.blurb, { hi: "", en: "" }),
  };
}

function rowToIssue(r, lang) {
  return {
    id: r.id,
    title: pick(r.title, lang),
    period: pick(r.period, lang),
    text: pick(r.text, lang),
    cover: r.cover,
    pdf: r.pdf,
    year: r.year,
    volume: r.volume,
    number: r.number,
    pages: r.pages,
  };
}

function rowToPathCategory(r) {
  return {
    id: r.id,
    name: j(r.name, { hi: "", en: "" }),
    blurb: j(r.blurb, { hi: "", en: "" }),
  };
}

function rowToPathVideo(r) {
  return {
    id: r.id,
    category: r.category,
    youtubeId: r.youtube_id,
    order: r.ord,
    minutes: r.minutes,
    title: j(r.title, { hi: "", en: "" }),
    description: j(r.description, { hi: "", en: "" }),
    level: j(r.level, { hi: "", en: "" }),
  };
}

// ---------- stories ----------

export async function getStories() {
  const db = await dbOrNull();
  if (!db) return staticStories;
  try {
    const { results } = await db
      .prepare(
        "SELECT * FROM stories WHERE status='published' ORDER BY featured DESC, ord ASC, date DESC"
      )
      .all();
    return (results || []).map(rowToStory);
  } catch (e) {
    warnOnce("stories", e?.message || e);
    return staticStories;
  }
}

export async function getStory(slug) {
  const db = await dbOrNull();
  if (!db) return staticGetStory(slug) || null;
  try {
    const row = await db
      .prepare("SELECT * FROM stories WHERE slug = ? AND status='published'")
      .bind(slug)
      .first();
    return row ? rowToStory(row) : null;
  } catch (e) {
    warnOnce("story", e?.message || e);
    return staticGetStory(slug) || null;
  }
}

export async function getStoryCategories() {
  const db = await dbOrNull();
  if (!db) return staticStoryCategories;
  try {
    const { results } = await db
      .prepare("SELECT * FROM story_categories WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map(rowToStoryCategory);
  } catch (e) {
    warnOnce("story categories", e?.message || e);
    return staticStoryCategories;
  }
}

export async function getStoryAuthor(id) {
  const db = await dbOrNull();
  if (!db) return null;
  try {
    const row = await db
      .prepare("SELECT * FROM story_authors WHERE id = ? AND status='published'")
      .bind(id)
      .first();
    return row ? rowToStoryAuthor(row) : null;
  } catch (e) {
    warnOnce("story author", e?.message || e);
    return null;
  }
}

// Resolve a story author for rendering. With D1 present, a missing author falls back
// to the publication byline instead of resurrecting a deleted static author.
export async function resolveAuthor(t, id, lang = "en") {
  const db = await dbOrNull();
  if (!db) return staticGetAuthor(t, id);
  try {
    const row = await db
      .prepare("SELECT * FROM story_authors WHERE id = ? AND status='published'")
      .bind(id)
      .first();
    if (row) {
      const a = rowToStoryAuthor(row);
      return {
        id: a.id,
        name: a.name?.[lang] ?? a.name?.en ?? a.name?.hi ?? "",
        role: a.role?.[lang] ?? a.role?.en ?? a.role?.hi ?? "",
        photo: a.photo,
        text: a.text?.[lang] ?? a.text?.en ?? a.text?.hi ?? "",
      };
    }
  } catch (e) {
    warnOnce("story author", e?.message || e);
  }
  return { id: id || "team", name: t.brand.name, role: "", photo: "/images/logo.png", text: "" };
}

// ---------- people ----------

export async function getPeople() {
  const db = await dbOrNull();
  if (!db) return staticPeople;
  try {
    const { results } = await db
      .prepare("SELECT * FROM people WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map(rowToPerson);
  } catch (e) {
    warnOnce("people", e?.message || e);
    return staticPeople;
  }
}

export async function getPerson(slug) {
  const db = await dbOrNull();
  if (!db) return staticGetPerson(slug) || null;
  try {
    const row = await db
      .prepare("SELECT * FROM people WHERE slug = ? AND status='published'")
      .bind(slug)
      .first();
    return row ? rowToPerson(row) : null;
  } catch (e) {
    warnOnce("person", e?.message || e);
    return staticGetPerson(slug) || null;
  }
}

// ---------- initiatives ----------

export async function getInitiatives() {
  const db = await dbOrNull();
  if (!db) return staticInitiatives;
  try {
    const { results } = await db
      .prepare("SELECT * FROM initiatives WHERE status='published' ORDER BY year DESC, ord ASC")
      .all();
    return (results || []).map(rowToInitiative);
  } catch (e) {
    warnOnce("initiatives", e?.message || e);
    return staticInitiatives;
  }
}

export async function getInitiative(slug) {
  const db = await dbOrNull();
  if (!db) return staticGetInitiative(slug) || null;
  try {
    const row = await db
      .prepare("SELECT * FROM initiatives WHERE slug = ? AND status='published'")
      .bind(slug)
      .first();
    return row ? rowToInitiative(row) : null;
  } catch (e) {
    warnOnce("initiative", e?.message || e);
    return staticGetInitiative(slug) || null;
  }
}

export async function getInitiativeCategories() {
  const db = await dbOrNull();
  if (!db) return staticInitiativeCategories;
  try {
    const { results } = await db
      .prepare("SELECT * FROM initiative_categories WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map(rowToInitiativeCategory);
  } catch (e) {
    warnOnce("initiative categories", e?.message || e);
    return staticInitiativeCategories;
  }
}

// ---------- magazine issues ----------

export async function getIssues(lang) {
  const db = await dbOrNull();
  if (!db) return staticContent[lang]?.issues || staticContent.en.issues || [];
  try {
    const { results } = await db
      .prepare("SELECT * FROM issues WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map((r) => rowToIssue(r, lang));
  } catch (e) {
    warnOnce("issues", e?.message || e);
    return staticContent[lang]?.issues || staticContent.en.issues || [];
  }
}

export async function getIssueMeta() {
  const db = await dbOrNull();
  if (!db) return staticIssueMeta;
  try {
    const row = await db.prepare("SELECT value FROM site_settings WHERE key='issueMeta'").first();
    return j(row?.value, staticIssueMeta) || staticIssueMeta;
  } catch {
    return staticIssueMeta;
  }
}

export async function getArchiveYears() {
  const db = await dbOrNull();
  if (!db) return staticArchiveYears;
  try {
    const row = await db.prepare("SELECT value FROM site_settings WHERE key='archiveYears'").first();
    return j(row?.value, staticArchiveYears) || staticArchiveYears;
  } catch {
    return staticArchiveYears;
  }
}

export async function getIssuePreviews() {
  const db = await dbOrNull();
  if (!db) return staticIssuePreviews;
  try {
    const row = await db.prepare("SELECT value FROM site_settings WHERE key='issuePreviews'").first();
    return j(row?.value, staticIssuePreviews) || staticIssuePreviews;
  } catch {
    return staticIssuePreviews;
  }
}

// ---------- Pathshaala ----------

export async function getPathshaalaCategories() {
  const db = await dbOrNull();
  if (!db) return staticPathCategories;
  try {
    const { results } = await db
      .prepare("SELECT * FROM pathshaala_categories WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map(rowToPathCategory);
  } catch (e) {
    warnOnce("pathshaala categories", e?.message || e);
    return staticPathCategories;
  }
}

export async function getPathshaalaVideos() {
  const db = await dbOrNull();
  if (!db) return staticPathVideos;
  try {
    const { results } = await db
      .prepare("SELECT * FROM pathshaala_videos WHERE status='published' ORDER BY ord ASC")
      .all();
    return (results || []).map(rowToPathVideo);
  } catch (e) {
    warnOnce("pathshaala videos", e?.message || e);
    return staticPathVideos;
  }
}

// ---------- settings ----------

export async function getSetting(key) {
  const db = await dbOrNull();
  if (!db) return null;
  try {
    const row = await db.prepare("SELECT value FROM site_settings WHERE key=?").bind(key).first();
    return j(row?.value, null);
  } catch {
    return null;
  }
}

// ---------- composition helpers ----------

export async function getSiteDetails() {
  const db = await dbOrNull();
  if (!db) return staticSite;
  try {
    const row = await db.prepare("SELECT value FROM site_settings WHERE key='site'").first();
    const stored = j(row?.value, null);
    return stored ? { ...staticSite, ...stored } : staticSite;
  } catch {
    return staticSite;
  }
}

// Static UI copy (fallback) + edited copy from D1 + live magazine issues.
export async function getSiteContent(lang) {
  const base = staticContent[lang] || staticContent.en;
  const db = await dbOrNull();
  let edited = null;
  if (db) {
    try {
      const row = await db.prepare("SELECT value FROM site_settings WHERE key=?").bind(`content.${lang}`).first();
      edited = j(row?.value, null);
    } catch {
      edited = null;
    }
  }
  const [issues, site] = await Promise.all([getIssues(lang), getSiteDetails()]);
  return {
    ...base,
    ...(edited && typeof edited === "object" ? edited : {}),
    issues,
    site,
  };
}

// Quarter metadata derived from an issue id (`2015-q3`) so new admin-created
// issues appear in the archive without editing the issueMeta setting.
export function issueMetaFor(issue) {
  const id = String(issue?.id || "");
  const m = /^(\d{4})-q([1-4])$/i.exec(id);
  if (m) return { year: Number(m[1]), q: Number(m[2]) };
  return { year: Number(issue?.year) || 0, q: 1 };
}
