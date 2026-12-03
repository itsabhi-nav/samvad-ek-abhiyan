# Samvad Admin — Cloudflare scaffold

> **Full end-to-end plan / handoff:** [`BACKEND-PLAN.md`](./BACKEND-PLAN.md) — read this first.
> It covers current state, milestones M1–M10, exact files, schema, auth, API contracts,
> local tests, deployment commands, risks, and rollback.

All-Cloudflare, $0 target: **Next.js app on Cloudflare Pages/Workers (OpenNext) + D1 (SQLite) + R2 + admin.**

## What this scaffold already includes (verified locally)

- `wrangler.toml` — D1 binding `DB`, R2 binding `MEDIA`, `nodejs_compat`.
- `db/schema.sql` — full D1 schema (stories, categories, story_authors, people, initiatives, issues, Pathshaala, site_settings, media, subscribers, enquiries, admins, audit_log, drafts/status/ord/SEO/timestamps).
- `db/seed.mjs` — generates `db/seed.sql` from the **current** `lib/*.js` + `public` content. **Schema + seed applied cleanly on real SQLite** (`node:sqlite` test).
- `lib/db.js` — D1 accessor + published-only read helpers.
- `lib/auth.js` — single-admin auth: env credentials + **signed httpOnly cookie** + timing-safe compare. No third party.
- `app/admin/*` — protected `/admin` + `/admin/login`; `/admin` excluded from locale middleware + own root layout.
- API routes: `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/health`, `POST /api/subscribe`, `POST /api/contact`.
- `lib/api.js` — `submitSubscriber` / `submitEnquiry` now POST to those routes (was frontend-only stubs).
- `middleware.js` — `/admin` + `/api/*` excluded from `/hi` `/en` locale redirect.
- `.env.example`, `.dev.vars.example`, `.gitignore`.

`npx next build` passes. **Still NOT done (next steps, honest):** CRUD admin UI per section, R2 uploads + media library, full automated SEO pipeline, JSON-LD/OG image generation, publish/revalidate, audit log writes, CSV export, reading pages from D1 instead of static `lib/*.js`. Public site still reads static `lib/*.js`; DB is seeded but not yet wired into page reads.

## Setup (all free, no card)

```bash
# 1. install
npm install

# 2. Cloudflare account + CLI login
npx wrangler login

# 3. create D1
npx wrangler d1 create samvad
# -> paste printed database_id into wrangler.toml  [[d1_databases]].database_id

# 4. create R2 bucket
npx wrangler r2 bucket create samvad-media

# 5. schema (local + remote)
npx wrangler d1 execute samvad --local  --file=db/schema.sql
npx wrangler d1 execute samvad --remote --file=db/schema.sql

# 6. seed from current static content
node db/seed.mjs > db/seed.sql
npx wrangler d1 execute samvad --remote --file=db/seed.sql

# 7. secrets + site URL (local file, gitignored) + Cloudflare dashboard
cp .env.example .env.local           # edit SITE_URL + NEXT_PUBLIC_SITE_URL (same value) + admin secrets
# Cloudflare dashboard -> Workers -> Settings -> Variables (secrets):
#   SITE_URL, NEXT_PUBLIC_SITE_URL, ADMIN_USERNAME, ADMIN_PASSWORD, SESSION_SECRET
#   (ADMIN_* must NEVER be NEXT_PUBLIC_*)

# 8. Cloudflare Pages + OpenNext
npm i -D @opennextjs/cloudflare wrangler
npx opennextjs-cloudflare build
npx wrangler deploy        # or connect Git in Cloudflare dashboard
```

Local dev with bindings: `npx wrangler dev` or `npm run dev` (D1 `--local` seeded; `getCloudflareContext()` from `@opennextjs/cloudflare`).

## Auth
Single admin. Set `ADMIN_USERNAME` (default `admin`), `ADMIN_PASSWORD`, `SESSION_SECRET` in env (**server-only**). `/admin` + `/api/admin/*` require a signed `admin_session` cookie. Password compare is timing-safe; cookie `HttpOnly; Secure; SameSite=Lax`. Add CSRF + login rate-limiting before production. Multi-user (`admins` table, password hashing) is optional later.

> **Status:** the above is the original scaffold note. The production plan upgrades this to
> PBKDF2 hashing + CSRF + login rate limiting; see `BACKEND-PLAN.md` M3.
>
> **Existing databases:** apply `db/migrations/0002_login_attempts.sql` once:
> ```bash
> npx wrangler d1 execute samvad --remote --file=db/migrations/0002_login_attempts.sql
> ```
