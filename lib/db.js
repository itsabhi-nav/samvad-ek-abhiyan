// Thin Cloudflare D1 accessor.
//
// All queries MUST be parameterized: `qAll(sql, params)`, `qFirst`, `qRun`.
// Table/column names may only come from `lib/admin-entities.js` (fixed config), never
// from request input.
//
// Public reads live in `lib/store.js` (D1 + static fallback). This module is the raw layer.

import { getDB } from "./cf.js";

export async function dbReady() {
  try {
    return !!(await getDB());
  } catch {
    return false;
  }
}

async function requireDB() {
  const db = await getDB();
  if (!db) throw new Error("D1_NOT_CONFIGURED");
  return db;
}

export async function qAll(sql, params = []) {
  const db = await requireDB();
  const { results } = await db.prepare(sql).bind(...params).all();
  return results || [];
}

export async function qFirst(sql, params = []) {
  const db = await requireDB();
  return (await db.prepare(sql).bind(...params).first()) || null;
}

export async function qRun(sql, params = []) {
  const db = await requireDB();
  return db.prepare(sql).bind(...params).run();
}

export function j(value, fallback = null) {
  try {
    return value == null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

// ---- legacy helpers (kept for compatibility; no current callers) ----

export function getD1(env) {
  const db = env?.DB ?? globalThis.__D1__ ?? null;
  if (!db) throw new Error("D1 binding 'DB' not available");
  return db;
}

export async function all(env, sql, params = []) {
  const db = env?.DB ?? (await requireDB());
  const { results } = await db.prepare(sql).bind(...params).all();
  return results || [];
}

export async function first(env, sql, params = []) {
  const db = env?.DB ?? (await requireDB());
  return (await db.prepare(sql).bind(...params).first()) || null;
}

export async function run(env, sql, params = []) {
  const db = env?.DB ?? (await requireDB());
  return db.prepare(sql).bind(...params).run();
}

export function localizeStory(r, lang) {
  const pick = (x) => {
    const o = j(x, {});
    return o?.[lang] ?? o?.en ?? o?.hi ?? null;
  };
  const body = j(r.body, { hi: [], en: [] });
  return {
    slug: r.slug,
    date: r.date,
    category: r.category,
    authorId: r.author_id,
    image: r.image,
    position: r.position,
    readMins: r.read_mins,
    featured: !!r.featured,
    title: pick(r.title),
    excerpt: pick(r.excerpt),
    quote: pick(r.quote),
    body: body?.[lang] ?? body?.en ?? body?.hi ?? [],
    seo: j(r.seo, {}),
  };
}

// ---- public read helpers (published only; prefer lib/store.js in pages) ----

export async function getStories(env, { lang = "en", category = null } = {}) {
  const sql = `SELECT * FROM stories WHERE status='published' ${category ? "AND category=?" : ""} ORDER BY featured DESC, ord ASC, date DESC`;
  const rows = await all(env, sql, category ? [category] : []);
  return rows.map((r) => localizeStory(r, lang));
}

export async function getSiteSetting(env, key) {
  const row = await first(env, "SELECT value FROM site_settings WHERE key=?", [key]);
  return j(row?.value, null);
}

export async function getContent(env, lang) {
  return (await getSiteSetting(env, `content.${lang}`)) || {};
}
