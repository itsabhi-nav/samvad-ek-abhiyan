// Thin Cloudflare D1 accessor. On Cloudflare Pages/Workers, `env.DB` is the D1 binding.
// In `next dev`, use `getPlatform`/`getCloudflareContext` from @opennextjs/cloudflare, or
// run `npx wrangler d1 execute samvad --local`. See README.admin.md.
//
// Reads always filter status='published' for public pages.

export function getD1(env) {
  const db = env?.DB ?? globalThis.__D1__ ?? null;
  if (!db) throw new Error("D1 binding 'DB' not available");
  return db;
}

export async function all(env, sql, params = []) {
  const db = getD1(env);
  const { results } = await db.prepare(sql).bind(...params).all();
  return results || [];
}

export async function first(env, sql, params = []) {
  const db = getD1(env);
  return (await db.prepare(sql).bind(...params).first()) || null;
}

export async function run(env, sql, params = []) {
  const db = getD1(env);
  return db.prepare(sql).bind(...params).run();
}

export function j(value, fallback = null) {
  try { return value == null ? fallback : JSON.parse(value); }
  catch { return fallback; }
}

// ---- public read helpers (published only) ----
export async function getStories(env, { lang = "en", category = null } = {}) {
  const sql = `SELECT * FROM stories WHERE status='published' ${category ? "AND category=?" : ""} ORDER BY featured DESC, ord ASC, date DESC`;
  const rows = await all(env, sql, category ? [category] : []);
  return rows.map((r) => localizeStory(r, lang));
}

export function localizeStory(r, lang) {
  const pick = (x) => { const o = j(x, {}); return o?.[lang] ?? o?.en ?? o?.hi ?? null; };
  const body = j(r.body, { hi: [], en: [] });
  return {
    slug: r.slug, date: r.date, category: r.category, authorId: r.author_id,
    image: r.image, position: r.position, readMins: r.read_mins, featured: !!r.featured,
    title: pick(r.title), excerpt: pick(r.excerpt), quote: pick(r.quote),
    body: body?.[lang] ?? body?.en ?? body?.hi ?? [], seo: j(r.seo, {}),
  };
}

export async function getSiteSetting(env, key) {
  const row = await first(env, "SELECT value FROM site_settings WHERE key=?", [key]);
  return j(row?.value, null);
}

export async function getContent(env, lang) {
  return (await getSiteSetting(env, `content.${lang}`)) || {};
}
