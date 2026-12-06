# Samvad Admin + Cloudflare Backend — End-to-End Build Plan

> **Purpose:** This is the single handoff document for finishing the Samvad admin panel and Cloudflare backend.
> If the current agent runs out of context/limits, another model can read this file and continue from the
> exact same state without guessing.
>
> **Last updated:** 2026-12-04
> **Repo:** `/Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan`
> **Working branch:** `backend-wip` (local branch, HEAD `b1c15f1` + this plan commit)
> **Production branch:** `main` (Netlify, HEAD `a467324`) — do not disturb until Cloudflare is verified.
> **Out of scope:** `/Users/Abhinav/Downloads/personal--/naturalherbs` — do not touch it. It has no admin/DB.

---

## 0. TL;DR

- Admin panel is **only for Samvad**.
- No separate backend server. Same Next.js app:
  - public site: `app/[lang]/...`
  - admin UI: `app/admin/...`
  - backend/API: `app/api/...`
  - database: **Cloudflare D1** (SQLite)
  - media: **Cloudflare R2**
  - deploy: **Cloudflare Workers via OpenNext** (`wrangler`)
- Current state: scaffold exists on `backend-wip`, but admin CRUD, R2 uploads, CSRF, rate limiting,
  audit writes, CSV export, public D1 reads, and deployment are **not done**.
- Finish milestones **M1 → M10** in order. Commit after every milestone. Run `npm run build` after every milestone.
- Do **not** merge to `main`, change DNS, or delete Netlify until the Cloudflare deployment is fully verified
  and the owner approves the domain switch.

---

## 1. Verified current state (as of this plan)

Run these to confirm before starting:

```bash
cd /Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan
git status --short
git branch --show-current
git log --oneline -3
npx wrangler whoami
npm run build
```

Expected:

- Branch: `backend-wip`
- HEAD: `b1c15f1 Merge main into backend-wip: combine SEO/env changes with Cloudflare scaffold`
- Working tree: clean (or only this plan file)
- `wrangler whoami`: **not authenticated** → owner must run `npx wrangler login` before M9
- `npm run build`: passes (verified earlier with Node 24 / Next 15)

### What already exists (do not rewrite from scratch)

| Area | Files | State |
|---|---|---|
| D1 schema | `db/schema.sql` | 15 tables, needs `login_attempts` added |
| Seed generator | `db/seed.mjs` | Generates `db/seed.sql` from static `lib/*.js`; verified on SQLite |
| DB helper | `lib/db.js` | Basic D1 accessor, needs Cloudflare context wrapper |
| Auth | `lib/auth.js` | Single env admin, signed cookie; no PBKDF2/CSRF/rate limit |
| Admin shell | `app/admin/layout.jsx`, `app/admin/login/page.jsx`, `app/admin/page.jsx` | Placeholder UI |
| Admin APIs | `app/api/admin/login/route.js`, `logout/route.js`, `health/route.js` | Basic |
| Public form APIs | `app/api/subscribe/route.js`, `app/api/contact/route.js` | Store to D1 with soft fallback |
| Cloudflare config | `wrangler.toml`, `open-next.config.ts`, `package.json` | D1/R2 blocks commented out |
| Env examples | `.env.example`, `.dev.vars.example`, `.gitignore` | Present |
| Docs | `README.admin.md` | Setup notes + honest gaps |

### What is NOT done

- Admin CRUD UI for stories, categories, authors, people, initiatives, issues, Pathshaala, settings.
- R2 upload + media library.
- PBKDF2 password hashing, CSRF, login rate limiting, audit writes, CSV exports.
- Public pages reading D1 (they still read static `lib/*.js`).
- D1/R2 creation, secrets, deployment.
- Domain cutover (Netlify still production).

### Important repo facts

- `backend-wip` is a **local** branch (not on `origin` in earlier checks). Before handing to another machine/model:
  ```bash
  git push -u origin backend-wip
  ```
- `main` contains the SEO work and must stay deployable on Netlify.
- `NaturalHerbs` site is `https://mynaturalherbs.com` (separate repo, untouched).
- Samvad production domain: `https://samvadabhiyaan.com` (Netlify today).
- Public pages are currently statically generated from `lib/*.js`.
- `middleware.js` already excludes `/admin` and `/api/*` from the `/hi` `/en` locale redirect.
- `app/admin/layout.jsx` already sets `robots: { index: false, follow: false }`.

---

## 2. Target architecture

```
Cloudflare Worker (one deployment, OpenNext)
├── Public site
│   ├── app/[lang]/...             → SSR/force-dynamic, reads D1 with static fallback
│   ├── app/sitemap.js             → dynamic, reads D1
│   └── app/llms.txt/route.js      → dynamic, reads D1
├── Admin UI
│   ├── app/admin/login            → public login page
│   └── app/admin/(panel)/...      → auth-guarded dashboard, lists, forms
├── Backend
│   ├── app/api/admin/*            → auth + CSRF + validation + audit
│   ├── app/api/subscribe|contact  → public forms (already exists)
│   └── app/api/media/[...key]     → R2 read proxy
├── D1 binding  DB
└── R2 binding  MEDIA
```

### Core decisions

| Decision | Choice |
|---|---|
| Admin scope | Samvad only |
| Auth | Single primary admin, env-based credential; PBKDF2 hash preferred |
| Session | Signed HMAC cookie, `HttpOnly`, `Secure` in production, `SameSite=Lax` |
| CSRF | Per-session HMAC token, required on every admin mutation |
| Rate limit | D1 `login_attempts` table; in-memory fallback if D1 absent |
| Editor | Plain text / textarea paragraphs. No WYSIWYG. Optional lightweight preview |
| Bilingual fields | Separate `hi` + `en` inputs, stored as JSON `{hi,en}` |
| Repeatable fields | Raw JSON textarea (`facts`, `blocks`, `gallery`, `seo`) |
| Public reads | `lib/store.js` async adapter, static fallback on missing DB/error |
| Rendering | `force-dynamic` for DB-backed pages in v1 (no ISR cache configured yet) |
| Media URL | `/api/media/<key>` proxy unless `MEDIA_PUBLIC_URL` is set |
| Deploy | OpenNext + `wrangler`, one Worker |
| Cutover | Netlify stays live until Cloudflare smoke tests pass and owner approves DNS |

### Why `force-dynamic` in v1

OpenNext config currently has **no incremental cache backend**:
`open-next.config.ts` is `defineCloudflareConfig()` with no R2 cache. ISR would be unreliable.
So DB-backed pages should be `force-dynamic` and hit D1 per request. D1 is fast and the site is small.
Later, if desired, add an R2 incremental cache and switch to ISR/revalidate.

---

## 3. Non-negotiables

1. **No fabricated content, metrics, certifications, or testimonials.**
2. **No separate Express/Node backend.** Use Next.js route handlers only.
3. **No secrets in `NEXT_PUBLIC_*`.** `ADMIN_*`, `SESSION_SECRET` are server-only.
4. **Parameterized SQL only.** Table/column identifiers come from a fixed config, never user input.
5. **Auth on every `/api/admin/*` route**; hiding UI is not security.
6. **CSRF on every admin mutation**; rate-limit login.
7. **Validate all input**; reject unknown `entity` values.
8. **Preserve public design/functionality.** Only change data sources and add fallbacks.
9. **Keep Netlify production live** until Cloudflare is verified.
10. **No domain hardcoding.** Use `SITE_URL` / `NEXT_PUBLIC_SITE_URL`.
11. **Commit after each milestone**; never commit `.env.local`, `.dev.vars`, `db/seed.sql`, or secrets.
12. **Do not touch `../naturalherbs`.**

---

## 4. Environment variables

| Variable | Where | Required | Purpose |
|---|---|---|---|
| `SITE_URL` | build + runtime | yes | Canonical/sitemap/OG base |
| `NEXT_PUBLIC_SITE_URL` | build + runtime | yes | Same value, exposed to browser |
| `SESSION_SECRET` | runtime secret | yes | HMAC session + CSRF signing; min 32 random chars |
| `ADMIN_USERNAME` | runtime var | yes | Login username (default `admin`) |
| `ADMIN_PASSWORD_HASH` | runtime secret | preferred | PBKDF2 hash `pbkdf2$210000$<salt-b64>$<hash-b64>` |
| `ADMIN_PASSWORD` | runtime secret | bootstrap only | Plain fallback; remove after hash is set |
| `COOKIE_INSECURE` | local dev only | no | Set `1` if browser drops `Secure` cookie on localhost |
| `MEDIA_PUBLIC_URL` | runtime var | no | R2 custom/public base URL; else use `/api/media/<key>` |
| `STRICT_FORMS` | runtime var | no | Set `1` after D1 is live to reject form submits instead of no-op |
| `GOOGLE_SITE_VERIFICATION` | runtime/build | no | Existing SEO support |
| `BING_SITE_VERIFICATION` | runtime/build | no | Existing SEO support |
| `NEXT_PUBLIC_GA_ID` | build | no | Existing analytics support |

`wrangler.toml` (after D1/R2 creation):

```toml
[vars]
SITE_URL = "https://samvadabhiyaan.com"
NEXT_PUBLIC_SITE_URL = "https://samvadabhiyaan.com"

[[d1_databases]]
binding = "DB"
database_name = "samvad"
database_id = "<paste from wrangler d1 create>"

[[r2_buckets]]
binding = "MEDIA"
bucket_name = "samvad-media"
```

`NEXT_PUBLIC_*` is inlined at build time, so also pass it to the build command:

```bash
SITE_URL=https://samvadabhiyaan.com \
NEXT_PUBLIC_SITE_URL=https://samvadabhiyaan.com \
npm run deploy
```

---

## 5. Milestones

### M0 — Preflight (15 min)

1. Confirm branch, clean tree, build passes.
2. Read `README.admin.md`, `db/schema.sql`, `lib/*.js`, and this file.
3. Confirm `npx wrangler whoami`; if not authenticated, ask the owner to run `npx wrangler login`
   (do not ask for the password/token in chat).
4. Ask owner only for genuinely missing inputs:
   - final Cloudflare domain (likely `samvadabhiyaan.com`)
   - admin username (default `admin`)
   - whether Cloudflare Access is desired
   - R2 custom public domain (optional)
5. Decide: Workers **Free** vs **Paid ($5/mo)**. See risk R1 in §13.

**Commit:** none (or `docs: add backend plan`).

---

### M1 — Schema additions

**Goal:** add login rate-limit storage, keep schema idempotent.

Files:
- `db/schema.sql` (append)
- `db/migrations/0002_login_attempts.sql` (new)
- `README.admin.md` (mention migration)

Append to `db/schema.sql`:

```sql
---------- auth rate limiting ----------
CREATE TABLE IF NOT EXISTS login_attempts (
  id         TEXT PRIMARY KEY,
  ip         TEXT,
  username   TEXT,
  success    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip, created_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_user ON login_attempts(username, created_at);
```

`db/migrations/0002_login_attempts.sql` contains only the same block. For existing databases:

```bash
npx wrangler d1 execute samvad --local  --file=db/migrations/0002_login_attempts.sql
npx wrangler d1 execute samvad --remote --file=db/migrations/0002_login_attempts.sql
```

Verify schema locally (Node 24 has `node:sqlite`):

```bash
node - <<'NODE'
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const db = new DatabaseSync(':memory:');
db.exec(fs.readFileSync('db/schema.sql', 'utf8'));
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log(tables.map(t => t.name).join('\n'));
db.exec("INSERT INTO login_attempts (id,ip,username,success) VALUES ('x','1.2.3.4','admin',0)");
console.log(db.prepare('SELECT COUNT(*) c FROM login_attempts').get());
NODE
```

**Commit:** `feat(db): add login_attempts table for rate limiting`.

---

### M2 — Cloudflare context + DB/R2 layer

**Goal:** one safe way to access `env.DB` / `env.MEDIA` both in `next dev` and on Workers.

Files:
- `lib/cf.js` (new)
- `lib/db.js` (rewrite, keep legacy exports)
- `next.config.mjs` (add `initOpenNextCloudflareForDev`)

#### `lib/cf.js`

```js
// Safe Cloudflare context access. Never throws; returns {} if bindings are absent.
export async function cfContext() {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    // async:true is required during SSG/dev; sync mode throws in static routes.
    return await getCloudflareContext({ async: true });
  } catch {
    return { env: (typeof process !== "undefined" ? process.env : {}) || {}, cf: {}, ctx: {} };
  }
}

export async function cfEnv() {
  const ctx = await cfContext();
  return ctx.env || {};
}

export async function getDB() {
  const env = await cfEnv();
  return env.DB || globalThis.__D1__ || null;
}

export async function getMEDIA() {
  const env = await cfEnv();
  return env.MEDIA || null;
}
```

#### `lib/db.js`

Rewrite to expose:

```js
import { getDB } from "./cf";

export async function dbReady() {
  try { return !!(await getDB()); } catch { return false; }
}

export async function qAll(sql, params = []) {
  const db = await getDB();
  if (!db) throw new Error("D1_NOT_CONFIGURED");
  const { results } = await db.prepare(sql).bind(...params).all();
  return results || [];
}

export async function qFirst(sql, params = []) {
  const db = await getDB();
  if (!db) throw new Error("D1_NOT_CONFIGURED");
  return (await db.prepare(sql).bind(...params).first()) || null;
}

export async function qRun(sql, params = []) {
  const db = await getDB();
  if (!db) throw new Error("D1_NOT_CONFIGURED");
  return db.prepare(sql).bind(...params).run();
}

export function j(value, fallback = null) {
  try { return value == null ? fallback : JSON.parse(value); }
  catch { return fallback; }
}
```

Keep legacy `all(env, sql, params)`, `first(...)`, `run(...)`, `getStories(...)`, `getSiteSetting(...)`,
`getContent(...)` wrappers if any existing code imports them. Search first:

```bash
grep -rn "from \"@/lib/db\"" app components lib
```

#### `next.config.mjs`

At the top:

```js
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
```

This lets `next dev` use `wrangler.toml` bindings. Keep existing headers/webpack config.

**Verify:** `npm run build` still passes. `lib/cf.js` must not throw during build.

**Commit:** `feat(cf): add safe Cloudflare context and D1/R2 helpers`.

---

### M3 — Auth hardening

**Goal:** PBKDF2 hashing, signed sessions with expiry, CSRF, login rate limiting, page/API guards.

Files:
- `lib/auth.js` (rewrite)
- `lib/admin-guard.js` (new)
- `lib/audit.js` (new)
- `scripts/hash-password.mjs` (new)
- `package.json` (optional script `hash-password`)
- `app/api/admin/login/route.js` (rewrite)
- `app/api/admin/logout/route.js` (update)
- `app/api/admin/health/route.js` (update)
- `app/admin/login/page.jsx` (update)

#### Password hashing

- Algorithm: PBKDF2-HMAC-SHA-256, 210,000 iterations, 16-byte random salt, 32-byte output.
- Stored format: `pbkdf2$210000$<salt-b64>$<hash-b64>`.
- Accept plaintext `ADMIN_PASSWORD` only as bootstrap fallback; hash wins if both exist.
- Generate a hash:

```bash
node scripts/hash-password.mjs 'your-strong-password'
# pbkdf2$210000$...
```

`scripts/hash-password.mjs`:

```js
// Usage: node scripts/hash-password.mjs 'password'
const { subtle } = globalThis.crypto;
const enc = new TextEncoder();
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const password = process.argv[2];
if (!password || password.length < 12) {
  console.error("Provide a password of at least 12 characters.");
  process.exit(1);
}
const iterations = 210000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
console.log(`pbkdf2$${iterations}$${b64(salt)}$${b64(new Uint8Array(bits))}`);
```

#### Session token

- Payload JSON: `{ sub, iat, exp, jti }`, `exp = iat + 7 days`.
- `payloadB64 = base64url(JSON.stringify(payload))`.
- `token = payloadB64 + "." + HMAC-SHA256(SESSION_SECRET, "session:" + payloadB64)`.
- Verify: timing-safe signature compare, parse, check `exp`, check `sub === ADMIN_USERNAME`.
- Rotating `SESSION_SECRET` invalidates all sessions.

#### CSRF

- `csrf = HMAC-SHA256(SESSION_SECRET, "csrf:" + sessionToken)` truncated to 43 chars.
- Send as hidden `_csrf` form field or `x-csrf-token` header.
- Every admin POST route calls `verifyCsrf`.
- Login does not need CSRF (no session yet), but rate limiting applies.

#### Cookies

```js
const secure = process.env.COOKIE_INSECURE === "1" ? "" : "; Secure";
`${COOKIE}=${encodeURIComponent(token)}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=${ttl}`
```

- Production: `Secure` always.
- Local `wrangler dev`: if the browser drops the cookie, set `COOKIE_INSECURE=1` in `.dev.vars`.

#### Login rate limit

- Count failed attempts in the last 15 minutes.
- Block if `failures_by_ip >= 10` OR `failures_by_username >= 5`.
- Record success/failure in `login_attempts`.
- If D1 is unavailable, use an in-memory `Map` (per isolate) and log a warning.
- Best-effort cleanup: delete attempts older than 1 day on login.
- IP: `cf-connecting-ip` → first `x-forwarded-for` → `"unknown"`.

#### API guards

```js
export async function getSession(req) {
  return verifySessionToken(readCookie(req));
}
export async function requireAdminApi(req) {
  const session = await getSession(req);
  return session || null;
}
```

Return `401 JSON { error: "unauthorized" }` from APIs, `redirect("/admin/login")` from pages.

#### Page guard (`lib/admin-guard.js`)

```js
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken, readCookieFromHeader } from "./auth";

export async function requirePageAdmin() {
  const h = await headers();
  const session = await verifySessionToken(readCookieFromHeader(h.get("cookie")));
  if (!session) redirect("/admin/login");
  return session;
}
```

#### Login route behavior

- Accept `formData()`.
- Read `username`, `password`, optional `next`.
- Rate-limit → redirect `/admin/login?error=rate` (303) or JSON 429.
- Invalid → record failure → redirect `/admin/login?error=1` (303).
- Valid → record success → create token → set cookie → redirect to safe internal `next` or `/admin`.
- Never reflect raw errors or stack traces.
- `Cache-Control: no-store`.

#### Logout route

- POST only.
- If authenticated, verify CSRF.
- Clear cookie; redirect `/admin/login`.
- Logout CSRF is low risk but required for consistency.

#### Health route

- `GET /api/admin/health` requires auth.
- Returns `{ ok, admin: true, db: "ok" | "not-configured" | "error" }`.
- Do not expose DB error details to unauthenticated users.

#### Login page

- Form posts to `/api/admin/login`.
- Show generic error for `error=1`; specific message for `error=rate`.
- Add a setup hint if `ADMIN_PASSWORD_HASH`/`ADMIN_PASSWORD` is missing (server-side check only).
- Keep it simple; no client JS required.

**Local tests (M3):**

```bash
node - <<'NODE'
const { hashPassword, verifyPassword, createSessionToken, verifySessionToken, csrfForToken } = await import('./lib/auth.js');
const h = await hashPassword('correct horse battery staple');
console.log('hash', h.slice(0, 20), await verifyPassword('correct horse battery staple', h), await verifyPassword('wrong', h));
process.env.SESSION_SECRET = 'x'.repeat(64);
process.env.ADMIN_USERNAME = 'admin';
const t = await createSessionToken('admin');
console.log('session', !!(await verifySessionToken(t)), await verifySessionToken(t + 'x'));
console.log('csrf', (await csrfForToken(t)).length);
NODE
```

> Note: `lib/auth.js` uses `process.env` fallback; set env vars in the test command.

**Commit:** `feat(auth): PBKDF2, signed sessions, CSRF, rate limiting`.

---

### M4 — Entity registry

**Goal:** one config that drives list pages, forms, validation, and save/delete routes.

File: `lib/admin-entities.js` (new)

#### Shape

```js
export const ENTITIES = {
  stories: {
    label: "Stories",
    table: "stories",
    pk: "id",
    idFrom: "slug",              // new pk = slug
    order: "ord ASC, date DESC",
    search: ["slug", "title"],
    list: ["title", "slug", "status", "date", "category", "featured"],
    timestamps: true,            // created_at/updated_at exist
    fields: [
      { name: "slug", label: "Slug", type: "text", required: true, help: "URL: /stories/<slug>" },
      { name: "status", label: "Status", type: "select", options: ["draft", "published", "archived"], default: "draft" },
      { name: "date", label: "Date", type: "date" },
      { name: "category", label: "Category", type: "select", optionsFrom: "story_categories" },
      { name: "author_id", label: "Author", type: "select", optionsFrom: "story_authors" },
      { name: "image", label: "Image URL", type: "text", help: "Use /images/... or an uploaded /api/media/... URL" },
      { name: "position", label: "Image position", type: "text", help: "e.g. 50% 40%" },
      { name: "read_mins", label: "Read minutes", type: "number" },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "ord", label: "Order", type: "number", default: 0 },
      { name: "title", label: "Title", type: "bilingual-text", required: true },
      { name: "excerpt", label: "Excerpt", type: "bilingual-textarea" },
      { name: "quote", label: "Quote", type: "bilingual-textarea" },
      { name: "body", label: "Body paragraphs", type: "bilingual-paras", help: "Separate paragraphs with a blank line" },
      { name: "seo", label: "SEO overrides (JSON)", type: "json" },
    ],
  },
  // ... all entities below
};
```

#### Field types

| Type | Storage | Parse rule |
|---|---|---|
| `text` | TEXT | trim; empty → `null` |
| `textarea` | TEXT | trim; empty → `null` |
| `date` | TEXT | `YYYY-MM-DD` or null |
| `number` | INTEGER/REAL | `Number` or null; reject NaN |
| `checkbox` | INTEGER | `1` / `0` |
| `select` | TEXT | must be in `options` |
| `json` | TEXT | `JSON.parse`; empty → null; invalid → validation error |
| `bilingual-text` | TEXT JSON | `{hi,en}`; both empty → null; required needs at least one |
| `bilingual-textarea` | TEXT JSON | same |
| `bilingual-paras` | TEXT JSON | `{hi:[...],en:[...]}`; split on blank lines |
| `hidden` | — | internal only |

Form input names:

- scalar: `fieldName` (e.g. `slug`)
- bilingual: `title.hi`, `title.en` (dots are valid in `FormData`)
- hidden pk: `_id`
- CSRF: `_csrf`

#### Full entity list

| Entity (URL) | Table | PK | Notes |
|---|---|---|---|
| `stories` | `stories` | `id` | `idFrom: slug` |
| `story_categories` | `story_categories` | `id` | id entered on create |
| `story_authors` | `story_authors` | `id` | id entered on create |
| `people` | `people` | `id` | `idFrom: slug` |
| `initiatives` | `initiatives` | `id` | `idFrom: slug` |
| `initiative_categories` | `initiative_categories` | `id` | id entered on create |
| `issues` | `issues` | `id` | id entered; PDF via upload |
| `pathshaala_categories` | `pathshaala_categories` | `id` | id entered |
| `pathshaala_videos` | `pathshaala_videos` | `id` | id entered |
| `media` | `media` | `id` | read-only list + upload |
| `subscribers` | `subscribers` | `id` | read-only + CSV |
| `enquiries` | `enquiries` | `id` | read-only + mark read + CSV |
| `settings` | `site_settings` | `key` | JSON value editor |
| `audit` | `audit_log` | `id` | read-only |

#### Field reference for remaining entities

`story_categories`: `id` (text, create only), `image`, `position` (text), `name` (bilingual-text, required),
`blurb` (bilingual-textarea), `ord` (number), `status` (select).

`story_authors`: `id` (text, create only), `photo`, `name` (bilingual-text, required), `role` (bilingual-text),
`text` (bilingual-textarea), `ord`, `status`.

`people`: `slug` (required), `photo`, `position`, `name` (bilingual-text, required), `role` (bilingual-text),
`short` (bilingual-textarea), `facts` (json), `blocks` (json), `ord`, `status`, `seo` (json).

`initiatives`: `slug` (required), `status`, `category` (select from `initiative_categories`), `year` (number),
`image`, `position`, `title` (bilingual-text, required), `excerpt` (bilingual-textarea),
`body` (bilingual-paras), `facts` (json), `document` (json), `gallery` (json), `ord`, `seo`.

`initiative_categories`: `id` (create only), `name` (bilingual-text, required), `blurb`, `ord`, `status`.

`issues`: `id` (create only), `status`, `cover` (text), `pdf` (text), `title` (bilingual-text, required),
`period` (bilingual-text), `year`, `volume`, `number`, `pages` (numbers), `text` (bilingual-textarea),
`ord`, `seo`.

`pathshaala_categories`: `id` (create only), `name` (bilingual-text, required), `blurb`, `ord`, `status`.

`pathshaala_videos`: `id` (create only), `status`, `category` (select from `pathshaala_categories`),
`youtube_id` (text, required), `ord`, `minutes` (number), `title` (bilingual-text, required),
`description` (bilingual-textarea), `level` (bilingual-text).

`settings`: `key` (text, pk, editable on create), `value` (json, required).

#### Helpers in the same file

```js
export function getEntity(name) { return ENTITIES[name] || null; }

export function parseEntityForm(cfg, formData) {
  // returns { id, data } or throws ValidationError
}

export function displayCell(cfg, row, field) {
  // JSON → "en / hi", arrays → "[n items]", boolean → Yes/No
}
```

Validation rules:

- Known entity only.
- Required fields non-empty (bilingual: at least one language).
- `slug` regex: `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`.
- `youtube_id`: allow `[A-Za-z0-9_-]{6,20}` (or full URL → extract id).
- `number`: finite.
- `select`: value in options or in DB-derived options.
- `json`: parseable.
- Length caps: text 500, textarea 20,000, JSON 200,000.
- Strip control characters from slugs/text.
- On DB unique violation, show a friendly "slug/id already exists".

**Commit:** `feat(admin): add entity registry and validation`.

---

### M5 — Admin UI

**Goal:** a usable, clean, server-rendered admin.

Files:
- `app/admin/admin.css` (new)
- `app/admin/layout.jsx` (update, import CSS)
- `app/admin/login/page.jsx` (update)
- Delete `app/admin/page.jsx`
- `app/admin/(panel)/layout.jsx` (new, auth guard + nav)
- `app/admin/(panel)/page.jsx` (new dashboard, URL `/admin`)
- `app/admin/(panel)/[entity]/page.jsx` (new list)
- `app/admin/(panel)/[entity]/[id]/page.jsx` (new form; `id === "new"` creates)
- `components/admin/BodyPreview.jsx` (optional client preview)

#### Route structure

```
app/admin/layout.jsx                 → html/body + CSS (no auth; login needs it)
app/admin/login/page.jsx             → /admin/login
app/admin/(panel)/layout.jsx         → auth guard + sidebar (URL unchanged)
app/admin/(panel)/page.jsx           → /admin
app/admin/(panel)/[entity]/page.jsx  → /admin/stories etc.
app/admin/(panel)/[entity]/[id]/page.jsx → /admin/stories/new, /admin/stories/foo
```

Static `login` wins over dynamic `[entity]` at the same level; Next resolves this correctly.
Do not leave the old `app/admin/page.jsx` in place — it conflicts with `/admin`.

#### Dashboard

- Show DB status banner:
  - DB missing → setup commands (create D1, apply schema, seed).
  - DB ok → counts.
- Counts query (single round trip):

```sql
SELECT
  (SELECT COUNT(*) FROM stories) AS stories,
  (SELECT COUNT(*) FROM stories WHERE status='draft') AS story_drafts,
  (SELECT COUNT(*) FROM people) AS people,
  (SELECT COUNT(*) FROM initiatives) AS initiatives,
  (SELECT COUNT(*) FROM issues) AS issues,
  (SELECT COUNT(*) FROM pathshaala_videos) AS videos,
  (SELECT COUNT(*) FROM media) AS media,
  (SELECT COUNT(*) FROM subscribers) AS subscribers,
  (SELECT COUNT(*) FROM enquiries WHERE read=0) AS unread_enquiries;
```

- Recent audit entries (10).
- Quick links to each entity + `/admin/health` (or show status inline).

#### List page

- Validate `entity`; unknown → `notFound()`.
- Read-only entities (`media`, `subscribers`, `enquiries`, `audit`) branch to custom views.
- Table columns from `cfg.list`; values via `displayCell`.
- Search: `?q=` against `cfg.search` using `LIKE ?` (parameterized).
- Optional status filter: `?status=`.
- Pagination: `?page=` with `LIMIT 50 OFFSET ?`.
- "New" button for writable entities (except `settings`, which gets "New key").
- Row actions: Edit, Delete (POST form with `_csrf`).
- Flash messages from `?saved=1`, `?deleted=1`, `?error=...`.
- **Subscribers/enquiries:** export CSV link `/api/admin/export/subscribers` etc.; enquiries get "Mark read".
- **Media:** upload form (multipart, `_csrf`) + grid of thumbnails; show URL in a readonly input/code block.
- **Settings:** list keys with edit links and a "New key" action.
- **Audit:** table only.

#### Edit/create page

- `id === "new"` → empty defaults; otherwise load row by pk.
- Render fields per type; bilingual side-by-side on desktop.
- Hidden `_csrf` + `_id`.
- Submit button; "Cancel" back to list.
- Delete button on edit (POST form, confirm text).
- Show field help text; JSON fields in monospace.
- Optional `BodyPreview` client component for `bilingual-paras` (live paragraph preview).
- On validation error: redirect back with `?error=...` (simple). If time permits, use a server action
  to re-render with values; not required for v1.

#### Admin CSS

Plain CSS, no Tailwind. Suggested:

```css
:root { --bg:#f6f5f2; --panel:#fff; --ink:#1d1c1a; --muted:#6b6862; --line:#e4e0d8; --accent:#8a1c1c; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font-family: ui-sans-serif, system-ui, sans-serif; }
.admin-shell { display:grid; grid-template-columns:240px 1fr; min-height:100vh; }
.admin-nav { background:#151412; color:#f3efe7; padding:24px 16px; }
.admin-nav a { color:#ddd6c8; text-decoration:none; display:block; padding:7px 10px; border-radius:6px; }
.admin-nav a:hover, .admin-nav a[aria-current="page"] { background:#2a2723; color:#fff; }
.admin-main { padding:32px; max-width:1200px; }
.admin-card { background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:20px; }
.admin-table { width:100%; border-collapse:collapse; }
.admin-table th, .admin-table td { text-align:left; padding:10px; border-bottom:1px solid var(--line); vertical-align:top; }
.admin-form { display:grid; gap:16px; max-width:900px; }
.admin-form label { display:grid; gap:6px; font-weight:600; }
.admin-form input, .admin-form select, .admin-form textarea { font:inherit; padding:9px 10px; border:1px solid var(--line); border-radius:6px; width:100%; }
.admin-form textarea { min-height:110px; font-family: ui-monospace, monospace; }
.admin-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.admin-actions { display:flex; gap:10px; flex-wrap:wrap; }
.admin-btn { padding:9px 14px; border-radius:6px; border:1px solid var(--line); background:#fff; cursor:pointer; }
.admin-btn--primary { background:var(--accent); color:#fff; border-color:var(--accent); }
.admin-flash { padding:10px 14px; border-radius:6px; margin-bottom:16px; background:#e9f5ea; }
.admin-flash--error { background:#fbeaea; }
@media (max-width:800px){ .admin-shell{grid-template-columns:1fr} .admin-nav{position:static} .admin-row{grid-template-columns:1fr} .admin-main{padding:18px} }
```

#### Admin layout nav

- Dashboard, Stories, Categories, Authors, People, Initiatives, Initiative categories,
  Issues, Pathshaala categories, Pathshaala videos, Media, Subscribers, Enquiries, Settings, Audit.
- Footer: "View site" + logout form (POST `/api/admin/logout` with `_csrf`).
- `metadata: { robots: { index:false, follow:false } }`.

**Commit:** `feat(admin): dashboard, generic lists/forms, media/settings/audit UI`.

---

### M6 — Admin API routes

**Goal:** all mutations server-side with auth + CSRF + validation + audit.

Files:
- `app/api/admin/save/[entity]/route.js` (new)
- `app/api/admin/delete/[entity]/route.js` (new)
- `app/api/admin/upload/route.js` (new)
- `app/api/admin/export/[type]/route.js` (new)
- `app/api/admin/mark-read/route.js` (new)
- `app/api/media/[...key]/route.js` (new, public read proxy)
- Update `login`, `logout`, `health`

#### Save route

`POST /api/admin/save/[entity]`

1. `const session = await requireAdminApi(req)` → 401 if null.
2. Validate entity; reject read-only entities → 403.
3. `const form = await req.formData()`.
4. `verifyCsrf(req, form.get("_csrf"))` → 403.
5. `const { id, data } = parseEntityForm(cfg, form)`.
6. Build SQL:
   - create: `INSERT INTO ${cfg.table} (${cols}) VALUES (${placeholders})`
   - update: `UPDATE ${cfg.table} SET ${sets}${timestamps ? ", updated_at=datetime('now')" : ""} WHERE ${cfg.pk}=?`
   - Identifiers come from config only.
7. On create:
   - `id = data[cfg.pk] || (cfg.idFrom ? data[cfg.idFrom] : null) || ${prefix}_${crypto.randomUUID().slice(0,8)}`
   - For `stories`/`people`/`initiatives`, `idFrom` is `slug`.
   - For categories/issues/videos, the admin enters `id`.
8. Audit: `logAudit({ admin: session.sub, action: isNew ? "create" : "update", entity, entityId: id, diff })`.
9. Redirect `/admin/${entity}?saved=1` (or JSON if `Accept: application/json`).
10. Catch validation/DB errors → redirect `?error=...` or JSON 400. Never leak SQL.

Create body fields off in create form as needed.

#### Delete route

`POST /api/admin/delete/[entity]`

1. Auth + CSRF.
2. Known writable entity; read-only rejected.
3. `_id` required.
4. Special case `media`: read `r2_key` first, delete R2 object (`MEDIA.delete(key)`), then delete row.
5. Delete row with parameterized `DELETE FROM ${table} WHERE ${pk}=?`.
6. Audit `delete`.
7. Redirect `?deleted=1`.

#### Upload route

`POST /api/admin/upload`

1. Auth + CSRF.
2. `formData()`; `file = form.get("file")`.
3. Validate:
   - `file.size > 0`
   - images ≤ 10 MB; PDFs/docs ≤ 25 MB
   - allowed MIME: `image/jpeg`, `image/png`, `image/webp`, `image/avif`, `image/svg+xml` (or block SVG),
     `application/pdf`
   - extension from MIME, not user filename
4. Key: `uploads/${yyyy}/${mm}/${crypto.randomUUID()}-${safeName}`; sanitize name to `[a-zA-Z0-9._-]`.
5. `await MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } })`.
6. Public URL:
   - `MEDIA_PUBLIC_URL` set → `${base}/${key}`
   - else `/api/media/${key}`
7. Insert `media` row (`id`, `kind`, `r2_key`, `url`, `filename`, `mime`, `bytes`, `title`, `created_at`).
8. Audit `upload`.
9. Redirect `/admin/media?saved=1` (or JSON `{ ok, url, id }`).

If R2 is not bound → 503 with "R2 not configured" (do not crash).

#### Media proxy

`GET /api/media/[...key]`

- Public, no auth.
- Join `params.key` with `/`; reject `..`, leading `/`, control chars.
- `const obj = await MEDIA.get(key)`; 404 if missing.
- Return `obj.body` with:
  - `Content-Type: obj.httpMetadata?.contentType || application/octet-stream`
  - `Cache-Control: public, max-age=31536000, immutable`
  - `Content-Disposition: inline; filename="..."` (sanitize)
- Optional `?download=1` → `attachment`.

#### Export route

`GET /api/admin/export/[type]`

- Auth required (cookie).
- Types: `subscribers`, `enquiries`, `audit`.
- CSV with UTF-8 BOM (`\uFEFF`), CRLF, proper quote escaping.
- `Content-Type: text/csv; charset=utf-8`
- `Content-Disposition: attachment; filename="samvad-<type>-<date>.csv"`
- `Cache-Control: no-store`.
- No CSRF needed for GET (read-only).

#### Mark-read route

`POST /api/admin/mark-read`

- Auth + CSRF.
- `_id` required; `UPDATE enquiries SET read=1 WHERE id=?`.
- Audit optional.
- Redirect `/admin/enquiries?read=1`.

#### CSRF helper usage

```js
import { verifyCsrf, requireAdminApi } from "@/lib/auth";

const session = await requireAdminApi(req);
if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
if (!(await verifyCsrf(req, form.get("_csrf")))) {
  return NextResponse.json({ error: "invalid csrf" }, { status: 403 });
}
```

**Commit:** `feat(api): admin save/delete/upload/export with auth+csrf+audit`.

---

### M7 — Public D1 wiring (stories first, then the rest)

**Goal:** admin edits appear on the public site without redeploy, while a missing DB never breaks the site.

Files:
- `lib/store.js` (new)
- `app/[lang]/layout.jsx`
- `app/[lang]/page.jsx`
- `app/[lang]/stories/page.jsx`
- `app/[lang]/stories/[slug]/page.jsx`
- `app/[lang]/about/page.jsx`
- `app/[lang]/about/[slug]/page.jsx`
- `app/[lang]/initiatives/page.jsx`
- `app/[lang]/initiatives/[slug]/page.jsx`
- `app/[lang]/magazine/page.jsx`
- `app/[lang]/magazine/[id]/page.jsx`
- `app/[lang]/pathshaala/page.jsx`
- `app/sitemap.js`
- `app/llms.txt/route.js`
- `components/Header.jsx`, `Footer.jsx`, `StoryCard.jsx`, `TopicsBento.jsx`, `PathShaalaBrowser.jsx`
- `lib/authors.js` (story author fallback)

#### Rendering rule

Add to `app/[lang]/layout.jsx`:

```js
export const dynamic = "force-dynamic";
```

Remove `generateStaticParams` from the layout and from detail pages (or leave it only if Next accepts it
with force-dynamic; safer to remove). Add `export const dynamic = "force-dynamic"` to pages that read D1.

> Why: no ISR cache is configured. Force-dynamic guarantees edits are visible immediately.
> Later optimization: add R2 incremental cache in `open-next.config.ts` and switch to `revalidate`.

#### `lib/store.js`

Principles:

- Try D1; if **DB missing** or **query throws**, return static `lib/*.js` data and `console.warn` once.
- Do **not** silently fall back when DB is present but a requested slug is missing → let the page 404.
- Return the **same shapes** as the static modules (bilingual objects, not localized strings), because
  components expect `{hi,en}`.

Skeleton:

```js
import { getDB } from "./cf";
import { j } from "./db";
import * as staticStories from "./stories";
import * as staticInitiatives from "./initiatives";
import * as staticPeople from "./people";
import * as staticPathshaala from "./pathshaala";
import { content as staticContent } from "./content";

async function db() { return getDB(); }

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

export async function getStories() {
  const d = await db();
  if (!d) return staticStories.stories;
  try {
    const { results } = await d.prepare(
      "SELECT * FROM stories WHERE status='published' ORDER BY featured DESC, ord ASC, date DESC"
    ).all();
    return (results || []).map(rowToStory);
  } catch (e) {
    console.warn("[store] stories fallback:", e?.message);
    return staticStories.stories;
  }
}

export async function getStory(slug) {
  const d = await db();
  if (!d) return staticStories.getStory(slug);
  try {
    const row = await d.prepare("SELECT * FROM stories WHERE slug=? AND status='published'").bind(slug).first();
    return row ? rowToStory(row) : null; // no static fallback when DB is present
  } catch (e) {
    console.warn("[store] story fallback:", e?.message);
    return staticStories.getStory(slug);
  }
}
```

Add functions:

| Function | Source | Shape |
|---|---|---|
| `getStories()` | `stories` | static story shape |
| `getStory(slug)` | `stories` | static story shape / null |
| `getStoryCategories()` | `story_categories` | `{id,image,position,name,blurb}` |
| `getStoryAuthors()` | `story_authors` | `{id,photo,name,role,text}` |
| `getPeople()` | `people` | static person shape |
| `getPerson(slug)` | `people` | static person shape / null |
| `getInitiatives()` | `initiatives` | static initiative shape |
| `getInitiative(slug)` | `initiatives` | static initiative shape / null |
| `getInitiativeCategories()` | `initiative_categories` | `{id,name,blurb}` |
| `getIssues(lang)` | `issues` | localized objects matching `t.issues` |
| `getPathshaalaCategories()` | `pathshaala_categories` | `{id,name,blurb}` |
| `getPathshaalaVideos()` | `pathshaala_videos` | `{id,category,youtubeId,order,minutes,title,description,level}` |
| `getSetting(key)` | `site_settings` | parsed JSON / null |

Mapping notes:

- `people.facts` / `blocks`: JSON parse.
- `initiatives.facts` / `document` / `gallery`: JSON parse.
- `pathshaala_videos.youtube_id` → `youtubeId`; `ord` → `order`.
- `issues`: build localized `{id,title,period,text,cover,pdf,year,volume,number,pages}` for the requested lang.
  `issueMeta`, `archiveYears`, `issuePreviews` remain from `site_settings` + static fallback.
- `getSetting("site")` can override `site` values (url/email/phone) if desired; optional v1.

#### Components to refactor

Current client components import static data, which cannot await D1:

| Component | Change |
|---|---|
| `components/Header.jsx` | Remove `categories` import; accept `categories` prop from layout |
| `components/Footer.jsx` | Same |
| `components/StoryCard.jsx` | Remove `getCategory` static import; accept `categories` prop or `categoryName` |
| `components/TopicsBento.jsx` | Accept `categories` and `stories` props; remove static imports |
| `components/PathShaalaBrowser.jsx` | Compute category/video maps from props; remove static helper imports |
| `components/StoriesBrowser.jsx` | Already receives props; pass `categories` down to `StoryCard` |
| `lib/authors.js` | Keep static fallback; story detail uses `getStoryAuthors()` and resolves DB author first |

`app/[lang]/layout.jsx`:

```js
const [stories, categories, storyAuthors] = await Promise.all([...]);
```

Build the search index from DB data. Pass `categories` to `Header`/`Footer`.

#### Page-by-page changes

- **Home:** `sortedStories()` → `await getStories()`; pass `categories`/`stories` to `TopicsBento`.
- **Stories list:** `await getStories()` + `await getStoryCategories()`.
- **Story detail:** `await getStory(slug)`, `await getStories()`, resolve author from DB.
- **About list/detail:** `await getPeople()`, `await getPerson(slug)`.
- **Initiatives list/detail:** `await getInitiatives()`, `await getInitiativeCategories()`, `await getInitiative(slug)`.
- **Magazine list/detail:** `await getIssues(lang)` + settings; keep `issueMeta` fallback.
- **Pathshaala:** `await getPathshaalaCategories()`, `await getPathshaalaVideos()`.
- **Sitemap:** make `async`, read DB arrays; `export const dynamic = "force-dynamic"`.
- **llms.txt:** make `async GET`, read DB; change `force-static` → `force-dynamic`.

#### Caching / publish

- With `force-dynamic`, saves are visible immediately.
- Still call `revalidatePath` from save/delete routes (best effort) so a future ISR switch works:
  ```js
  import { revalidatePath } from "next/cache";
  revalidatePath(`/[lang]/stories`, "page");
  ```
  Wrap in try/catch; with force-dynamic it is a no-op.
- Do not cache admin responses.

#### Static fallback policy (important)

- DB missing → static data (site works on Netlify/build).
- DB query error → static data + warning.
- DB present and row missing → `notFound()` (do not resurrect deleted content).
- Run seed **before** pointing traffic at the Worker, otherwise collections will be empty.

**Commit:** `feat(public): read stories/people/initiatives/issues/pathshaala from D1 with fallback`.

---

### M8 — Local testing

**Goal:** prove auth, CRUD, upload, exports, and public reads before deploy.

#### 8.1 Build

```bash
npm run build
```

Must exit 0 with no D1 binding.

#### 8.2 Local D1 + preview

```bash
npx wrangler d1 execute samvad --local --file=db/schema.sql
SITE_URL=https://samvadabhiyaan.com node db/seed.mjs > db/seed.sql
npx wrangler d1 execute samvad --local --file=db/seed.sql
npm run preview   # OpenNext build + wrangler preview
```

If `wrangler.toml` D1 binding is still commented, `getCloudflareContext` has no DB.
Uncomment locally (with a placeholder id) to test; `wrangler dev` local D1 works before remote creation.

#### 8.3 Login + CSRF + CRUD smoke test

```bash
BASE=http://localhost:8787
JAR=/tmp/samvad-cookies.txt
rm -f "$JAR"

# login
curl -sS -i -c "$JAR" -b "$JAR" \
  -X POST -d 'username=admin&password=dev-password' \
  "$BASE/api/admin/login" | head -20

# dashboard should load
curl -sS -b "$JAR" -o /dev/null -w '%{http_code}\n' "$BASE/admin"

# extract CSRF from a form
CSRF=$(curl -sS -b "$JAR" "$BASE/admin/stories/new" \
  | grep -o 'name="_csrf" value="[^"]*"' | head -1 | sed 's/.*value="//;s/"//')
echo "csrf=$CSRF"

# create a draft story
curl -sS -i -b "$JAR" -X POST \
  --data-urlencode "_csrf=$CSRF" \
  --data-urlencode "slug=smoke-test" \
  --data-urlencode "status=draft" \
  --data-urlencode "title.hi=स्मोक टेस्ट" \
  --data-urlencode "title.en=Smoke test" \
  --data-urlencode "body.hi=पहला पैराग्राफ" \
  --data-urlencode "body.en=First paragraph" \
  "$BASE/api/admin/save/stories" | head -20

# public page should NOT show draft; publish it, then it should
# export
curl -sS -b "$JAR" "$BASE/api/admin/export/subscribers" | head -3
```

Also verify:

- Wrong password → error; 6th failure → rate limited.
- Tampered session cookie → redirected to login.
- Missing `_csrf` → 403.
- Unknown entity → 404/400.
- Delete story → gone from public list.
- Upload image (if R2 local binding configured) → appears in media list and `/api/media/...` serves it.
- `next dev` with `initOpenNextCloudflareForDev` still works if preferred.

#### 8.4 Security assertions

```bash
# no secrets in client bundle
grep -R "SESSION_SECRET\|ADMIN_PASSWORD" .next/static 2>/dev/null | head
# no hardcoded production domain in code (docs/env examples allowed)
grep -rn "samvadabhiyaan.com" app components lib 2>/dev/null | head
# admin must be noindex
curl -sS "$BASE/admin/login" | grep -i "noindex" | head
```

**Commit:** testing fixes only, then `chore: local smoke tests for admin`.

---

### M9 — Cloudflare deployment

> **Blocked until owner runs `npx wrangler login`.** Never ask for the password/token in chat.

#### 9.1 Authenticate

```bash
npx wrangler login
npx wrangler whoami
```

#### 9.2 Create D1

```bash
npx wrangler d1 create samvad
```

Copy the printed `database_id` into `wrangler.toml`, uncomment the `[[d1_databases]]` block.

#### 9.3 Create R2

```bash
npx wrangler r2 bucket create samvad-media
```

Uncomment the `[[r2_buckets]]` block.

#### 9.4 Apply schema + seed (remote)

```bash
npx wrangler d1 execute samvad --remote --file=db/schema.sql
SITE_URL=https://samvadabhiyaan.com node db/seed.mjs > db/seed.sql
npx wrangler d1 execute samvad --remote --file=db/seed.sql
```

Verify:

```bash
npx wrangler d1 execute samvad --remote --command "SELECT COUNT(*) AS stories FROM stories;"
npx wrangler d1 execute samvad --remote --command "SELECT COUNT(*) AS people FROM people;"
```

#### 9.5 Secrets

```bash
# generate once, store safely
node scripts/hash-password.mjs 'use-a-long-random-password'
npx wrangler secret put SESSION_SECRET        # 32+ random chars
npx wrangler secret put ADMIN_PASSWORD_HASH   # pbkdf2$...
npx wrangler secret put ADMIN_USERNAME        # or put it in [vars]
```

Optional: `MEDIA_PUBLIC_URL`, `STRICT_FORMS=1`, GA/verification vars.

#### 9.6 Build + deploy

```bash
SITE_URL=https://samvadabhiyaan.com \
NEXT_PUBLIC_SITE_URL=https://samvadabhiyaan.com \
npm run deploy
```

Or separately:

```bash
npx opennextjs-cloudflare build
npx wrangler deploy
```

#### 9.7 First deploy verification (workers.dev URL)

Before touching DNS:

1. `GET /api/admin/health` without cookie → 401.
2. `GET /admin` → redirect to `/admin/login`.
3. Login works; cookie is `HttpOnly; Secure; SameSite=Lax`.
4. Dashboard counts match seed.
5. Create/edit/delete a draft story; publish; open `/en/stories` and `/hi/stories`; verify it appears.
6. Upload an image; verify `/api/media/...` serves it and it appears in media list.
7. Submit subscribe/contact forms; verify rows in D1.
8. Export CSV.
9. Check `sitemap.xml` includes DB content and canonical uses `SITE_URL`.
10. Check `/admin` response has `X-Robots-Tag: noindex` and `Cache-Control: no-store`.

#### 9.8 Custom domain (only after 9.7 passes)

- Cloudflare dashboard → Workers → `samvad-ek-abhiyan` → Settings → Domains & Routes → add
  `samvadabhiyaan.com` (and `www` if desired).
- Keep Netlify DNS untouched until the owner approves the switch.
- Rebuild with the final `SITE_URL` if it changed.
- After DNS switch, verify:
  - `https://samvadabhiyaan.com/` → Cloudflare
  - canonical/OG/sitemap use the final domain
  - old Netlify URL still reachable during transition
  - forms + admin work on the real domain

**Commit:** deploy config only; no secrets.

---

### M10 — Cutover, backups, rollback

#### Cutover checklist

- [ ] M9.7 smoke tests pass on `*.workers.dev`.
- [ ] Owner approves DNS switch.
- [ ] TTL lowered before the switch (optional).
- [ ] Add domain in Cloudflare; wait for certificate.
- [ ] Verify HTTPS, canonical, sitemap, robots, forms, admin.
- [ ] Keep Netlify deployment untouched for at least 7 days.
- [ ] Optional: Cloudflare Access in front of `/admin*` (Zero Trust free tier) as a second layer.

#### Backups

```bash
# D1 export (check exact flag with: npx wrangler d1 export --help)
npx wrangler d1 export samvad --remote --output=db/backup-$(date +%F).sql
```

Store backups outside the repo. `db/*.sql` backups are gitignored.

#### Rollback

- DNS: point back to Netlify (owner action).
- Worker: dashboard → Deployments → rollback to previous version.
- Sessions: rotate `SESSION_SECRET`.
- DB: restore from `d1 export` dump if a migration corrupts data.

#### Post-launch

- Add real GA4 ID / GSC / Bing tokens (owner).
- Replace sample stories/authors with real editorial content via admin.
- Add privacy policy / legal pages (owner + legal review).
- Optional: R2 incremental cache + ISR, Cloudflare Access, image optimization.

**Commit:** `docs: deployment and rollback notes`.

---

## 6. File-by-file change list

### New files

```
lib/cf.js
lib/admin-guard.js
lib/audit.js
lib/admin-entities.js
lib/store.js
lib/csv.js                         (optional helper)
scripts/hash-password.mjs
app/admin/admin.css
app/admin/(panel)/layout.jsx
app/admin/(panel)/page.jsx
app/admin/(panel)/[entity]/page.jsx
app/admin/(panel)/[entity]/[id]/page.jsx
components/admin/BodyPreview.jsx    (optional)
app/api/admin/save/[entity]/route.js
app/api/admin/delete/[entity]/route.js
app/api/admin/upload/route.js
app/api/admin/export/[type]/route.js
app/api/admin/mark-read/route.js
app/api/media/[...key]/route.js
db/migrations/0002_login_attempts.sql
```

### Modified

```
lib/auth.js                  rewrite (PBKDF2/session/CSRF/rate limit)
lib/db.js                    rewrite (context-aware qAll/qFirst/qRun)
lib/authors.js               DB author fallback
next.config.mjs              initOpenNextCloudflareForDev + admin no-store headers
db/schema.sql                add login_attempts
app/admin/layout.jsx         CSS import + metadata
app/admin/login/page.jsx     error states + setup hint
app/api/admin/login/route.js rate limit + cookie
app/api/admin/logout/route.js CSRF + clear cookie
app/api/admin/health/route.js new auth + DB check
app/[lang]/layout.jsx        await store; pass categories; force-dynamic
app/[lang]/page.jsx          store
app/[lang]/stories/page.jsx  store
app/[lang]/stories/[slug]/page.jsx store
app/[lang]/about/page.jsx    store
app/[lang]/about/[slug]/page.jsx store
app/[lang]/initiatives/page.jsx store
app/[lang]/initiatives/[slug]/page.jsx store
app/[lang]/magazine/page.jsx store
app/[lang]/magazine/[id]/page.jsx store
app/[lang]/pathshaala/page.jsx store
app/sitemap.js               async + dynamic
app/llms.txt/route.js        async + dynamic
components/Header.jsx        categories prop
components/Footer.jsx        categories prop
components/StoryCard.jsx     category prop
components/TopicsBento.jsx   categories/stories props
components/PathShaalaBrowser.jsx props-based maps
components/StoriesBrowser.jsx pass categories to StoryCard
wrangler.toml                uncomment D1/R2 at deploy time
README.admin.md              link to this plan + updated auth notes
```

### Deleted

```
app/admin/page.jsx           (replaced by app/admin/(panel)/page.jsx)
```

---

## 7. Schema reference

Current tables in `db/schema.sql`:

- `site_settings`
- `media`
- `story_categories`, `stories`, `story_authors`
- `people`
- `initiative_categories`, `initiatives`
- `issues`
- `pathshaala_categories`, `pathshaala_videos`
- `subscribers`, `enquiries`
- `admins` (optional, unused in v1)
- `audit_log`

Add:

- `login_attempts` (M1)

Key schema facts:

- Bilingual fields are JSON text: `{"hi": "...", "en": "..."}`.
- Paragraph fields are JSON text: `{"hi": ["p1", "p2"], "en": ["p1", "p2"]}`.
- `status`: `draft | published | archived`.
- `ord`: integer sort order.
- `stories`, `stories.slug`, `people.slug`, `initiatives.slug` are unique.
- `issues.id` is human-readable (e.g. `2015-q3`).
- `audit_log.diff` is JSON text.
- `media.r2_key` is the R2 object key; `media.url` is the public URL.

Do not change existing column names without a migration and a mapping update in `lib/admin-entities.js`
and `lib/store.js`.

---

## 8. API contract summary

| Method | Path | Auth | CSRF | Purpose |
|---|---|---|---|---|
| POST | `/api/admin/login` | no | no | Login; rate-limited |
| POST | `/api/admin/logout` | optional | if session | Clear cookie |
| GET | `/api/admin/health` | yes | no | Auth + D1 health |
| POST | `/api/admin/save/[entity]` | yes | yes | Create/update |
| POST | `/api/admin/delete/[entity]` | yes | yes | Delete (+R2 for media) |
| POST | `/api/admin/upload` | yes | yes | Upload to R2 |
| GET | `/api/admin/export/[type]` | yes | no | CSV: subscribers/enquiries/audit |
| POST | `/api/admin/mark-read` | yes | yes | Mark enquiry read |
| GET | `/api/media/[...key]` | no | no | R2 read proxy |
| POST | `/api/subscribe` | no | no | Public subscribe (existing) |
| POST | `/api/contact` | no | no | Public enquiry (existing) |

Common admin JSON errors:

- `401 { error: "unauthorized" }`
- `403 { error: "invalid csrf" }` / `{ error: "read only" }`
- `400 { error: "validation", details }`
- `503 { error: "database not configured" }` / `{ error: "r2 not configured" }`

---

## 9. Admin URL map

| URL | Screen |
|---|---|
| `/admin/login` | Login |
| `/admin` | Dashboard |
| `/admin/stories` | Stories list |
| `/admin/stories/new` | New story |
| `/admin/stories/<id>` | Edit story |
| `/admin/story_categories` | Story categories |
| `/admin/story_authors` | Story authors |
| `/admin/people` | People (/about) |
| `/admin/initiatives` | Initiatives |
| `/admin/initiative_categories` | Initiative categories |
| `/admin/issues` | Magazine issues |
| `/admin/pathshaala_categories` | Pathshaala categories |
| `/admin/pathshaala_videos` | Pathshaala videos |
| `/admin/media` | Media library + upload |
| `/admin/subscribers` | Subscribers + CSV |
| `/admin/enquiries` | Enquiries + mark read + CSV |
| `/admin/settings` | Site settings JSON |
| `/admin/audit` | Audit log |

`/admin` and all children are `noindex` and `Cache-Control: no-store`.

---

## 10. Public adapter mapping

| Static source | Store function | Notes |
|---|---|---|
| `lib/stories.js` `stories` | `getStories()` | same shape, bilingual objects |
| `getStory(slug)` | `getStory(slug)` | null when DB present and missing |
| `categories` | `getStoryCategories()` | used by Header/Footer/StoryCard/TopicsBento |
| `lib/people.js` `people` | `getPeople()` | facts/blocks JSON parsed |
| `getPerson(slug)` | `getPerson(slug)` | |
| `lib/initiatives.js` `initiatives` | `getInitiatives()` | facts/document/gallery JSON parsed |
| `getInitiative(slug)` | `getInitiative(slug)` | |
| `initiativeCategories` | `getInitiativeCategories()` | |
| `lib/pathshaala.js` | `getPathshaalaCategories()`, `getPathshaalaVideos()` | `ord`→`order`, `youtube_id`→`youtubeId` |
| `content[lang].issues` | `getIssues(lang)` | localized for the page |
| `site_settings` | `getSetting(key)` | optional `site` overrides |

Components that stay static on purpose (v1):

- `lib/content.js` UI copy/nav labels — admin editing of `content.*` is available in Settings but
  **not wired into public copy** in v1. Document this honestly in `README.admin.md`.
- `lib/seo.js` domain logic.
- `lib/schema.js` JSON-LD helpers.

---

## 11. Commands cheat sheet

```bash
# repo
cd /Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan
git status --short
git branch --show-current
git log --oneline -3

# install + build
npm install
npm run build

# Cloudflare auth (owner)
npx wrangler login
npx wrangler whoami

# D1
npx wrangler d1 create samvad
npx wrangler d1 execute samvad --local  --file=db/schema.sql
npx wrangler d1 execute samvad --remote --file=db/schema.sql
npx wrangler d1 execute samvad --remote --command "SELECT COUNT(*) FROM stories;"

# seed
SITE_URL=https://samvadabhiyaan.com node db/seed.mjs > db/seed.sql
npx wrangler d1 execute samvad --local  --file=db/seed.sql
npx wrangler d1 execute samvad --remote --file=db/seed.sql

# R2
npx wrangler r2 bucket create samvad-media

# secrets
node scripts/hash-password.mjs 'long-random-password'
npx wrangler secret put SESSION_SECRET
npx wrangler secret put ADMIN_PASSWORD_HASH
npx wrangler secret put ADMIN_USERNAME

# local preview
npm run preview

# deploy
SITE_URL=https://samvadabhiyaan.com \
NEXT_PUBLIC_SITE_URL=https://samvadabhiyaan.com \
npm run deploy

# logs
npx wrangler tail

# backup
npx wrangler d1 export samvad --remote --output=db/backup-$(date +%F).sql
```

---

## 12. Testing checklist

### Auth

- [ ] Correct credentials set cookie; wrong credentials do not.
- [ ] Cookie is `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/`.
- [ ] Tampered cookie rejected.
- [ ] Expired cookie rejected (unit test with short TTL).
- [ ] 6th failed login for same username within 15 min → rate limited.
- [ ] Missing CSRF on save/delete/upload → 403.
- [ ] CSRF from another session → 403.
- [ ] Logout clears cookie.
- [ ] Rotating `SESSION_SECRET` invalidates sessions.

### CRUD

- [ ] Create/edit/delete each writable entity.
- [ ] Required field validation.
- [ ] Slug regex + duplicate slug error.
- [ ] Bilingual fields save both languages.
- [ ] Paragraph fields split/store arrays.
- [ ] JSON fields reject invalid JSON.
- [ ] Status draft not visible publicly.
- [ ] Published visible on `/hi` and `/en`.
- [ ] Delete removes from public list.
- [ ] Settings JSON save/reload.
- [ ] Audit entry written for create/update/delete/upload.

### Media

- [ ] Upload image → row + object.
- [ ] `/api/media/<key>` serves correct content type + cache header.
- [ ] Oversize file rejected.
- [ ] Disallowed MIME rejected.
- [ ] Path traversal (`../`) rejected.
- [ ] Delete media removes row + R2 object.

### Public

- [ ] Home shows DB stories.
- [ ] Stories list/detail.
- [ ] About list/detail.
- [ ] Initiatives list/detail.
- [ ] Magazine list/detail.
- [ ] Pathshaala.
- [ ] Sitemap includes DB URLs + canonical domain.
- [ ] llms.txt includes DB content.
- [ ] Header/Footer categories from DB.
- [ ] Search palette includes DB stories.
- [ ] Missing DB → static fallback, site renders.
- [ ] D1 error → static fallback, warning logged.

### Security / SEO

- [ ] No `ADMIN_*`/`SESSION_SECRET` in `.next/static`.
- [ ] `/admin*` noindex + no-store.
- [ ] `robots.txt` disallows `/admin` and `/api/`.
- [ ] No SQL string interpolation from user input.
- [ ] No stack traces in responses.
- [ ] Public forms still work.
- [ ] `npm run build` exits 0.
- [ ] `npx wrangler deploy --dry-run` size acceptable.

---

## 13. Risk register (read before deploy)

### R1 — Workers free plan CPU/size limits (HIGH)

- PBKDF2 210k iterations may exceed the free plan's CPU budget on login.
- OpenNext + Next 15 + pdfjs may produce a Worker larger than the free 3 MiB compressed limit.
- **Measured (local dry run, M9 preflight):** Worker 6.8 MB raw / **1.36 MiB gzip**; under the
  free-plan size limit. CPU is still untested on Cloudflare; benchmark login after deploy.
- **Mitigation:**
  - Run `npx wrangler deploy --dry-run --outdir dist` and check size.
  - Benchmark login latency/CPU in `wrangler tail`.
  - If limits are hit: enable Workers Paid ($5/mo) or lower PBKDF2 iterations to 100k
    (with a long password + rate limit) or put Cloudflare Access in front of `/admin`.
  - Do not silently ship a login that fails on the free plan.

### R2 — `getCloudflareContext` during build

- Calling it at module top level in a static route throws.
- **Mitigation:** only call inside async functions, use `{ async: true }`, catch and fall back.
- DB-backed pages are `force-dynamic`.

### R3 — Cookie over local HTTP

- `Secure` cookies may be dropped in some local browsers.
- **Mitigation:** `COOKIE_INSECURE=1` in `.dev.vars` only.

### R4 — Static fallback masks seed mistakes

- If DB is missing, the site looks fine but admin edits go nowhere.
- **Mitigation:** dashboard shows DB status; health endpoint; seed before traffic.

### R5 — Public rendering cost

- `force-dynamic` hits D1 on every request.
- **Mitigation:** acceptable at this scale; later add R2 incremental cache + ISR.

### R6 — R2 public access

- No public bucket URL by default; media goes through the Worker proxy.
- **Mitigation:** optional `MEDIA_PUBLIC_URL` custom domain later.

### R7 — Large uploads

- Worker request body limits.
- **Mitigation:** 10 MB images / 25 MB PDFs; clear error messages.

### R8 — Route conflicts

- Old `app/admin/page.jsx` conflicts with `app/admin/(panel)/page.jsx`.
- **Mitigation:** delete the old file.

### R9 — JSON field corruption

- Invalid JSON can break public pages.
- **Mitigation:** validate on save; store fallback in `lib/store.js` parse helpers.

### R10 — Domain/SEO cutover

- Wrong `SITE_URL` breaks canonical/sitemap.
- **Mitigation:** set before build; verify live; keep Netlify rollback.

---

## 14. Honest scope boundaries (v1)

These are intentionally **not** included in v1; do not claim they are:

- WYSIWYG editor.
- Multi-user roles/permissions (only one primary admin; `admins` table unused).
- Draft preview links for unpublished stories.
- Full markdown rendering (paragraphs only).
- Editing public UI copy (`content.*`) from Settings is stored but not wired into pages.
- Scheduled publishing.
- Image resizing/optimization pipeline.
- Automatic deploy/rebuild hook.
- Full-text search across DB (search palette uses loaded content).
- Cloudflare Access integration (optional hardening).
- Legal/privacy policy content.

---

## 15. Owner inputs needed

1. `npx wrangler login` in a browser (never share the password/token in chat).
2. Final domain for Cloudflare build (`samvadabhiyaan.com` assumed).
3. Admin username (default `admin`) + strong password (enter via `wrangler secret`, not chat).
4. Decision: Workers Free vs Paid ($5/mo), based on R1.
5. Optional: R2 custom public domain; Cloudflare Access yes/no.
6. Real editorial content to replace samples (stories, author bios, certifications).
7. Legal/privacy approval.

---

## 16. Handoff prompt (copy-paste for another model)

```text
Repo: /Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan
Branch: backend-wip
Read BACKEND-PLAN.md fully before changing anything. It contains the verified current state,
the exact milestones M1–M10, file-by-file changes, schema, API contracts, security rules,
test commands, and deployment steps.

Rules:
- Admin/DB is for Samvad only. Do NOT touch /Users/Abhinav/Downloads/personal--/naturalherbs.
- No separate backend. Use Next.js App Router route handlers + Cloudflare D1 + R2 via OpenNext.
- Do not merge to main or change DNS until Cloudflare is verified and the owner approves.
- Do not commit secrets, .env.local, .dev.vars, or db/seed.sql.
- Keep the public design. Only wire data sources with static fallback.
- Every admin mutation needs auth + CSRF + validation + audit.
- Run `npm run build` and commit after every milestone.
- Cloudflare CLI is not authenticated; code/test locally and ask the owner to run
  `npx wrangler login` before M9. Never ask for the password/token in chat.
- If Workers free-plan CPU/size limits are hit, stop and report; do not ship a broken login.

Start at the first milestone not marked done in the progress log below. Reply short and plain
(Hinglish/English). Report blockers immediately.
```

---

## 17. Progress log

Update this table after every milestone. Keep commits short.

| Milestone | Status | Commit | Notes |
|---|---|---|---|
| M0 Preflight | ✅ verified | — | branch `backend-wip`, build passes, wrangler not logged in |
| M1 Schema (`login_attempts`) | ✅ done | `5dbdc36` | table + migration + schema test |
| M2 Cloudflare context + DB helpers | ✅ done | `ff82264` | safe context, D1/R2 helpers, admin headers |
| M3 Auth hardening | ✅ done | `f5d1a7e` | PBKDF2, signed session, CSRF, rate limiting |
| M4 Entity registry | ✅ done | `6180fb6` | validation + display helpers |
| M5 Admin UI | ✅ done | `1f61d66` | dashboard, lists, forms, media/settings/audit |
| M6 Admin API routes | ✅ done | `5b6dc3c` | save/delete/upload/export/mark-read + media proxy |
| M7 Public D1 wiring | ✅ done | `03a1202` | store adapter + public pages, dynamic sitemap/llms |
| M8 Local testing | ✅ done | `d13f7bb` | local D1+R2: login, CSRF, CRUD, upload, export, forms, public visibility |
| M8.5 Friendly admin UX | ✅ done (local) | — | auto slug/ID/order/read-time, real uploads, no JSON/URL/ID fields, facts/gallery/profile editors, site details page, delete removes unused R2 files |
| M8.6 Frontend data parity + limits | ✅ done (local) | — | website-text editor (`/admin/pages`) for all `content.hi/en`, archive/issue settings and content images/PDFs; field limits enforced on save; live counters; `*` file-size labels; site details + schema now read D1 |
| M8.7 Merge authors into People | ✅ done (local) | — | one team list; stories point at `people.id`; old `story_authors` hidden; migration `0003_merge_story_authors.sql` |
| M8.8 One enquiry inbox + email | ✅ done (local) | — | every form posts to `/api/contact` -> `enquiries`; owner email via Cloudflare `EMAIL` binding or Resend (`ENQUIRY_EMAIL_TO/FROM`); email failure never loses the enquiry |
| M9 Deploy | 🟨 in progress | — | Worker deployed on workers.dev; D1/R2, CRUD, auth and forms smoke-tested; settings/PDF flows tested locally in isolation. 30-second anonymous HTML cache: 0–1 ms CPU on hits, but uncached/cold requests still exceed the free 10 ms budget. Browser visual testing and email setup remain. Do not re-seed existing editorial data. |
| M10 Cutover | 🟨 in progress | — | owner requested switch; Cloudflare nameservers set and apex/www Worker routes enabled. Direct Cloudflare HTTPS, real-domain admin login and DB health pass; DNS still propagating. Monitor CPU; retain Netlify rollback. |

---

## 18. Definition of done

- Admin login/logout works with PBKDF2 + signed cookie + CSRF + rate limiting.
- All writable entities can be created, edited, deleted from the admin.
- Media upload works; media is served from R2 through the proxy.
- Subscribers/enquiries/audit are viewable; CSV export works.
- Public pages read D1; edits are visible without redeploy.
- Static fallback keeps the site alive if D1 is missing.
- Public forms store to D1.
- Audit log records admin mutations.
- `npm run build` passes; no secrets in the client bundle.
- Cloudflare deployment passes the M9.7 smoke tests.
- Netlify remains available for rollback until the owner approves cutover.

### Admin team accounts

Added owner-managed team accounts with unique usernames, generated passwords, immediate session revocation, owner-only account management and per-user activity attribution. The existing environment-based login remains the owner. Apply `db/migrations/0010_admin_users.sql` before deployment.
