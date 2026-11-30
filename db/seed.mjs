// Generate db/seed.sql from the current static lib/*.js content + public assets.
// Run: node db/seed.mjs > db/seed.sql
// Then: npx wrangler d1 execute samvad --remote --file=db/seed.sql
import { randomUUID } from "node:crypto";
import { site, content, issueMeta, archiveYears, issuePreviews } from "../lib/content.js";
import { categories as storyCategories, stories } from "../lib/stories.js";
import { initiativeCategories, initiatives } from "../lib/initiatives.js";
import { people } from "../lib/people.js";
import { pathshaalaCategories, pathshaalaVideos } from "../lib/pathshaala.js";

const out = [];
const esc = (s) => (s == null ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
const J = (v) => (v == null ? "NULL" : esc(JSON.stringify(v)));
const N = (v) => (v == null || v === "" ? "NULL" : Number(v));
const B = (v) => (v ? 1 : 0);
const id = (p) => `${p}_${randomUUID().slice(0, 8)}`;

// merge two language lists by key into {hi,en}
function mergeLang(hiArr = [], enArr = [], key = "id") {
  const map = new Map();
  for (const x of hiArr) map.set(x[key], { hi: x, en: null });
  for (const x of enArr) {
    const e = map.get(x[key]) || { hi: null, en: null };
    e.en = x;
    map.set(x[key], e);
  }
  return [...map.entries()].map(([k, v]) => ({ key: k, ...v }));
}
const both = (hi, en, field) => ({ hi: hi?.[field] ?? null, en: en?.[field] ?? null });

// ---------- site_settings ----------
const ENV_SITE_URL = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "").trim();
if (!ENV_SITE_URL) {
  console.warn("[seed] SITE_URL not set — seeded site.url will be omitted. Pass SITE_URL=https://your-domain when seeding.");
}
const seededSite = { ...site };
if (ENV_SITE_URL) seededSite.url = ENV_SITE_URL;
else delete seededSite.url;

const settings = {
  site: seededSite,
  "content.hi": content.hi,
  "content.en": content.en,
  issueMeta,
  archiveYears,
  issuePreviews,
};
for (const [k, v] of Object.entries(settings)) {
  out.push(`INSERT INTO site_settings (key,value) VALUES (${esc(k)},${J(v)})
ON CONFLICT(key) DO UPDATE SET value=excluded.value;`);
}

// ---------- story categories ----------
storyCategories.forEach((c, i) => {
  out.push(`INSERT INTO story_categories (id,image,position,name,blurb,ord,status) VALUES
(${esc(c.id)},${esc(c.image)},${esc(c.position)},${J(c.name)},${J(c.blurb)},${i},'published')
ON CONFLICT(id) DO UPDATE SET image=excluded.image,name=excluded.name,blurb=excluded.blurb,ord=excluded.ord;`);
});

// ---------- story authors (content.*.people + founder) ----------
const hiPeople = content.hi.people || [];
const enPeople = content.en.people || [];
mergeLang(hiPeople, enPeople, "id").forEach((m, i) => {
  const { hi, en } = m;
  out.push(`INSERT INTO story_authors (id,photo,name,role,text,ord,status) VALUES
(${esc(m.key)},${esc(hi?.photo || en?.photo)},
 ${J(both(hi, en, "name"))},${J(both(hi, en, "role"))},${J(both(hi, en, "text"))},${i},'published')
ON CONFLICT(id) DO UPDATE SET photo=excluded.photo,name=excluded.name,role=excluded.role,text=excluded.text;`);
});
// founder as 'aarti'
out.push(`INSERT INTO story_authors (id,photo,name,role,text,ord,status) VALUES
('aarti','/images/aarti-singh.jpg',
 ${J({ hi: content.hi.founder?.name, en: content.en.founder?.name })},
 ${J({ hi: content.hi.founder?.role, en: content.en.founder?.role })},
 ${J({ hi: content.hi.founder?.bio, en: content.en.founder?.bio })},-1,'published')
ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,text=excluded.text;`);

// ---------- stories ----------
stories.forEach((s, i) => {
  out.push(`INSERT INTO stories
(id,slug,status,date,category,author_id,image,position,read_mins,featured,ord,title,excerpt,quote,body,seo,created_at,updated_at)
VALUES
(${esc(s.slug)},${esc(s.slug)},'published',${esc(s.date)},${esc(s.category)},${esc(s.authorId)},
 ${esc(s.image)},${esc(s.position)},${N(s.readMins)},${B(s.featured)},${i},
 ${J(s.title)},${J(s.excerpt)},${J(s.quote)},${J(s.body)},NULL,datetime('now'),datetime('now'))
ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,title=excluded.title,excerpt=excluded.excerpt,body=excluded.body,updated_at=datetime('now');`);
});

// ---------- initiative categories ----------
initiativeCategories.forEach((c, i) => {
  out.push(`INSERT INTO initiative_categories (id,name,blurb,ord,status) VALUES
(${esc(c.id)},${J(c.name)},${J(c.blurb)},${i},'published')
ON CONFLICT(id) DO UPDATE SET name=excluded.name,blurb=excluded.blurb;`);
});

// ---------- initiatives ----------
initiatives.forEach((s, i) => {
  out.push(`INSERT INTO initiatives
(id,slug,status,category,year,image,position,title,excerpt,body,facts,document,gallery,ord,seo,created_at,updated_at)
VALUES
(${esc(s.slug)},${esc(s.slug)},'published',${esc(s.category)},${N(s.year)},${esc(s.image)},${esc(s.position)},
 ${J(s.title)},${J(s.excerpt)},${J(s.body)},${J(s.facts)},${J(s.document)},${J(s.gallery)},${i},NULL,datetime('now'),datetime('now'))
ON CONFLICT(id) DO UPDATE SET title=excluded.title,body=excluded.body,updated_at=datetime('now');`);
});

// ---------- people (/about) ----------
people.forEach((p, i) => {
  out.push(`INSERT INTO people (id,slug,photo,position,name,role,short,facts,blocks,ord,status,seo) VALUES
(${esc(p.slug)},${esc(p.slug)},${esc(p.photo)},${esc(p.position)},${J(p.name)},${J(p.role)},${J(p.short)},
 ${J(p.facts)},${J(p.blocks)},${i},'published',NULL)
ON CONFLICT(id) DO UPDATE SET name=excluded.name,role=excluded.role,short=excluded.short,blocks=excluded.blocks;`);
});

// ---------- Pathshaala ----------
pathshaalaCategories.forEach((c, i) => {
  out.push(`INSERT INTO pathshaala_categories (id,name,blurb,ord,status) VALUES
(${esc(c.id)},${J(c.name)},${J(c.blurb)},${i},'published')
ON CONFLICT(id) DO UPDATE SET name=excluded.name,blurb=excluded.blurb;`);
});
pathshaalaVideos.forEach((v, i) => {
  out.push(`INSERT INTO pathshaala_videos (id,status,category,youtube_id,ord,minutes,title,description,level) VALUES
(${esc(v.id)},'published',${esc(v.category)},${esc(v.youtubeId)},${N(v.order ?? i)},${N(v.minutes)},
 ${J(v.title)},${J(v.description)},${J(v.level)})
ON CONFLICT(id) DO UPDATE SET title=excluded.title,youtube_id=excluded.youtube_id;`);
});

// ---------- issues (merge hi/en lists by id) ----------
mergeLang(content.hi.issues || [], content.en.issues || [], "id").forEach((m, i) => {
  const { hi, en } = m;
  const base = hi || en || {};
  out.push(`INSERT INTO issues (id,status,cover,pdf,title,period,year,volume,number,pages,text,ord,seo) VALUES
(${esc(m.key)},'published',${esc(base.cover)},${esc(base.pdf)},
 ${J(both(hi, en, "title"))},${J(both(hi, en, "period"))},
 ${N(base.year)},${N(base.volume)},${N(base.number)},${N(base.pages)},
 ${J(both(hi, en, "text"))},${i},NULL)
ON CONFLICT(id) DO UPDATE SET title=excluded.title,period=excluded.period,text=excluded.text;`);
});

process.stdout.write(out.join("\n") + "\n");
