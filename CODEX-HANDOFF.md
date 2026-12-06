# Handoff context — Samvad Ek Abhiyan (admin + Cloudflare backend)

Last updated: 5 December 2026
Working directory: `/Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan`
Current branch: `backend-wip`
Current HEAD: `112261e`

Read this file first, then `BACKEND-PLAN.md` (the detailed milestone log).
This file is written so another developer/model (Codex) can continue without the chat history.

---

## 1. What this project is

A bilingual (Hindi / English) Next.js 15 news-magazine site **Samvad – Ek Abhiyan**
(`samvadabhiyaan.com`), plus a private admin panel for a single non-technical editor.

One Next.js app serves everything:

- public site: `/hi`, `/en` and all pages
- admin panel: `/admin`
- API routes: `/api/...`

It is deployed as **one Cloudflare Worker** using **OpenNext** (`@opennextjs/cloudflare`),
with **Cloudflare D1** (SQLite database) and **Cloudflare R2** (images + PDFs).

The owner requested the production domain cutover to Cloudflare. Worker routes have
been enabled; DNS propagation is still in progress. Netlify remains for rollback.
Backend work lives on `backend-wip`.

---

## 2. Current status (short)

- Code is feature-complete for the admin/backend, tested locally with local D1 + R2.
- Deployed to Cloudflare; production-domain Worker routes are enabled, DNS propagation is in progress.
- D1 and R2 are configured and seeded. See section 11 for verified status and remaining work.
- Free Cloudflare plan is a hard requirement. No paid upgrade.
- The owner is non-technical: admin UX must stay friendly (no JSON, IDs, slugs, order fields).

---

## 3. Stack

| Part | Choice |
|---|---|
| Framework | Next.js 15 (App Router), React 19 |
| Hosting | Cloudflare Workers via OpenNext |
| Database | Cloudflare D1 (binding `DB`) |
| Files | Cloudflare R2 (binding `MEDIA`) |
| Styling | Existing global CSS + `app/admin/admin.css` |
| Animation | framer-motion, lenis |
| PDF viewer | pdfjs-dist, page-flip |

`package.json` scripts:

```bash
npm run dev        # next dev
npm run build      # next build
npm run preview    # opennextjs-cloudflare build && preview (local worker on :8787)
npm run deploy     # opennextjs-cloudflare build && deploy
npm run hash-password -- "your-password"
```

---

## 4. Directory map (important files)

```text
app/
  [lang]/...                     public bilingual site
  admin/
    admin.css                    admin styles
    login/page.jsx               admin login
    (panel)/                     protected admin shell
      page.jsx                   dashboard
      [entity]/page.jsx          friendly list (search, pagination, delete)
      [entity]/[id]/page.jsx      friendly form (new/edit)
      site/page.jsx              phone/email/address/social/RNI editor
      pages/page.jsx             "Website text" editor (all content.hi/en)
  api/
    contact/route.js             ONE enquiry inbox (all form types) + email notify
    subscribe/route.js           newsletter subscribers
    media/[...key]/route.js      serves R2 files through /api/media/...
    admin/
      login|logout|health|mark-read
      save/[entity]/route.js     create/update + auto slug/ID/order/read-time
      delete/[entity]/route.js   delete + unused R2/media cleanup
      upload/route.js            image/PDF upload to R2
      export/[type]/route.js     CSV export
      site/route.js              site details save
      pages/route.js             website text + magazine settings save
  sitemap.js, robots.js, llms.txt/route.js, manifest.js

components/
  ...                            public UI
  admin/AdminNav.jsx             sidebar
  admin/AdminFields.jsx          MediaField, FactsField, GalleryField, ProfileField, DeleteButton
  admin/LimitedFields.jsx        live character counters
  admin/TreeEditor.jsx           friendly nested editor for website text

lib/
  content.js                     static site copy (hi/en) + issue meta/previews
  stories.js people.js initiatives.js pathshaala.js authors.js
  store.js                       D1-first reads with static fallback
  db.js                          qAll/qFirst/qRun (parameterized SQL)
  cf.js                          safe Cloudflare context / DB / R2 access
  auth.js                        PBKDF2, signed session cookie, CSRF, rate limit
  admin-guard.js                 page auth
  admin-entities.js              ENTITY REGISTRY: fields, validation, limits, auto values
  media-cleanup.js               deletes unused R2 objects + media rows
  notify.js                      enquiry email (Cloudflare EMAIL binding or Resend)
  seo.js schema.js env.js audit.js analytics.js

db/
  schema.sql                     all tables
  seed.mjs                       generates seed.sql from lib/*.js
  seed.sql                       generated, GITIGNORED
  migrations/0002_login_attempts.sql
  migrations/0003_merge_story_authors.sql
```

---

## 5. Data model (D1 tables)

| Table | Purpose |
|---|---|
| `stories` | published articles (`author_id` → `people.id`) |
| `story_categories` | story topics |
| `people` | team + story authors + full profile pages |
| `initiatives` | initiative pages (facts, gallery, PDF) |
| `initiative_categories` | initiative topics |
| `issues` | magazine issues (cover, PDF, year/quarter/volume/number/pages) |
| `pathshaala_categories` | learning categories |
| `pathshaala_videos` | learning videos (YouTube ids) |
| `media` | every uploaded R2 object (url, key, bytes, kind) |
| `subscribers` | newsletter list (unique email) |
| `enquiries` | ONE inbox for every enquiry (type/source/initiative/lang) |
| `site_settings` | key/value JSON: `site`, `content.hi`, `content.en`, `issueMeta`, `archiveYears`, `issuePreviews` |
| `admins` | optional admin table (v1 uses env password) |
| `audit_log` | every admin action |
| `login_attempts` | login rate limiting |

Bilingual values are stored as JSON text: `{"hi":"...","en":"..."}`.
Paragraph values: `{"hi":["p1","p2"],"en":["p1","p2"]}`.

`story_authors` still exists for rollback but is **hidden and unused**:
authors are managed in `people` now (migration `0003_merge_story_authors.sql`).

---

## 6. Admin panel

Route: `/admin/login`

What the editor can manage:

- Stories, story categories, People (incl. authors), Initiatives,
  initiative categories, Magazine issues, Pathshaala categories/videos
- Media library (uploaded files only)
- Subscribers, Enquiries (read-only + mark read), Activity log
- **Site details**: phone, email, website, contact person, address, social links, RNI
- **Website text**: every string in `content.hi` / `content.en`, plus magazine archive
  settings (`archiveYears`, `issueMeta`, `issuePreviews`)

Friendly-editor rules (do not regress):

- No JSON textareas, no raw `Slug`, `ID`, `Order`, `SEO`, `Image position` fields.
- Slug/ID/order/read-time/image position are generated on the server.
- Photos/PDFs are real uploads, never URL paste.
- Deleting an item also deletes its uploaded files when nothing else uses them.
- Every text field shows a live `used / max` counter.
- Upload fields show `Max 10 MB *` (photo) / `Max 25 MB *` (PDF).
- Field limits live in `lib/admin-entities.js` and are enforced again in `parseField`.

First section of a person's profile is the main profile; extra sections are optional
headings/tabs. The old "Group / tab" field was removed from the UI (data preserved).

---

## 7. Public data flow

`lib/store.js` is the adapter:

- If D1 exists → read from D1.
- If D1 is missing or a query fails → fall back to static `lib/*.js`.
- If D1 exists but a row is missing → return `null` (deleted content must NOT
  resurrect from the static fallback).

`getSiteContent(lang)` returns:

```js
{ ...staticContent[lang], ...editedContentFromD1, issues, site }
```

So admin edits to website text and site details show on every public page
(header, footer, contact, schema, llms.txt, etc.).

Public pages are `force-dynamic` because content comes from D1.

---

## 8. Enquiries, subscribers, email

- `/api/contact` is the **single enquiry endpoint** for every form type
  (`contact`, `initiative`, `advertise`, `other`) and writes to `enquiries`.
- Contact form (`components/SubscribeForm.jsx`, mode `contact`) posts there.
- The initiative enquiry component (`components/InitiativeEnquiryForm.jsx`) also
  posts there; it is currently not rendered on the site (WhatsApp CTA is used).
- Advertise / initiative WhatsApp buttons open WhatsApp directly and cannot be
  captured automatically. Converting them to forms would be a design decision.
- After saving, `lib/notify.js` tries to email the owner. Providers, first match:
  1. Cloudflare Email binding `EMAIL` (`env.EMAIL.send`)
  2. Resend API (`RESEND_API_KEY`)
- If email is not configured, the enquiry is still stored; the form never loses data.
- Subscribers are a separate mailing list, not enquiries.

Admin enquiry list now shows: date, type, name, email, phone, message, read.
CSV export contains every column.

---

## 9. Local development

Prerequisites: Node 20+, npm.

```bash
cd /Users/Abhinav/Downloads/personal--/samvad-ek-Abhiyan
npm install
npm run build
npx opennextjs-cloudflare build
npx opennextjs-cloudflare preview      # http://localhost:8787
```

Local D1/R2 state lives under `.wrangler/state/v3/`.
The local D1 file is machine-specific; find it with:

```bash
find .wrangler/state/v3/d1 -name "*.sqlite" | grep -v metadata
```

Useful local commands:

```bash
# inspect / edit local data
npx wrangler d1 execute samvad --local --command "select count(*) from stories;"

# apply schema / seed / migrations to a fresh local DB
npx wrangler d1 execute samvad --local --file=db/schema.sql
node db/seed.mjs > db/seed.sql
npx wrangler d1 execute samvad --local --file=db/seed.sql
npx wrangler d1 execute samvad --local --file=db/migrations/0003_merge_story_authors.sql
```

Local admin login: username `admin`. The password is in `.dev.vars`
(gitignored, never commit it). `.dev.vars` must contain `COOKIE_INSECURE=1` for
HTTP localhost, and the `ADMIN_PASSWORD_HASH` must keep a literal `$`
(do **not** escape it as `\$`, or login breaks).

Local seed counts (after tests/cleanup):

```text
stories=9  story_categories=6  people=6  initiatives=2  initiative_categories=2
issues=2  pathshaala_categories=4  pathshaala_videos=7  media=0  enquiries=0
```

Rebuild + restart after code changes:

```bash
# stop the process listening on 8787 first
npm run build
npx opennextjs-cloudflare build
npx opennextjs-cloudflare preview
```

Quick smoke test:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8787/hi
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8787/en/magazine
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8787/admin/login
```

---

## 10. Environment variables

Copy from `.env.example`:

| Variable | Needed |
|---|---|
| `SITE_URL`, `NEXT_PUBLIC_SITE_URL` | yes (canonical/sitemap/OG) |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (or `ADMIN_PASSWORD` bootstrap), `SESSION_SECRET` | yes |
| `COOKIE_INSECURE=1` | local HTTP only |
| `STRICT_FORMS=1` | after D1 is live |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | optional |
| `NEXT_PUBLIC_GA_ID` | optional |
| `CODEWIZARD_URL` / `NEXT_PUBLIC_CODEWIZARD_URL` | optional footer credit |
| `ENQUIRY_EMAIL_TO`, `ENQUIRY_EMAIL_FROM` | for enquiry emails |
| `RESEND_API_KEY` | if using Resend instead of Email binding |

Secrets belong in Cloudflare dashboard → Worker → Settings → Variables, or
`.dev.vars` / `.env.local` locally. Never commit them.

Password hash:

```bash
npm run hash-password -- "a long random password"
```

---

## 11. Cloudflare deployment (next steps)

**Progress, 5 December 2026 (supersedes older deployment status below):** Wrangler authenticated. The Cloudflare D1 database
`samvad` was created (ID `d932f65c-5007-4103-a8bf-b910c938080c`), configured in
`wrangler.toml`, and initialized with schema, seed, and migration 0003. Verified
counts: 9 stories, 6 people, 2 initiatives, 2 issues, 7 videos, 6 settings.
Do not rerun the seed on an existing database: it can overwrite editorial edits.
R2 was activated by the owner and the `samvad-media` Standard bucket was created.
The Worker was deployed to `https://samvad-ek-abhiyan.dubeyabhinav100.workers.dev`.
Its generated login is in the ignored, private `.wrangler/samvad-admin-login.txt`.
Public pages, admin login, D1, form submissions, R2 upload, shared-file protection,
and deletion passed live smoke tests; test data was removed. Email is not configured.
Live login with 210k PBKDF2 failed, and 100k PBKDF2 used too much CPU. Login now
uses `random-v1`: an HMAC verifier keyed by SESSION_SECRET for the existing
21-byte cryptographically random password only. Never use it with a human-chosen
password. If SESSION_SECRET is rotated, regenerate the verifier with the same new
secret or login will fail. PBKDF2 remains supported for other deployments.
The revised worker was deployed and four successful login checks measured
95 ms cold and 13, 8, 7 ms warm. Wrong password, CSRF, and rate limiting passed.
Anonymous HTML is cached at each Cloudflare location for 30 seconds; cached page
requests measured 0–1 ms CPU. Admin, cookies, APIs, query strings and Next.js RSC
requests bypass that cache; edits may take up to 30 seconds to show to anonymous
visitors. Uncached and cold requests have exceeded Workers Free's documented 10 ms
budget; Cloudflare allows some rollover, so success is not proof of Free-plan
reliability. Continue monitoring production.

At the owner's request, Hostinger nameservers were changed to
`anton.ns.cloudflare.com` and `mariah.ns.cloudflare.com`; Worker routes for the
apex and www hostnames are enabled on the active Cloudflare zone. Direct Cloudflare
HTTPS checks for both hostnames, actual-domain admin login and D1 health passed.
DNS is still propagating; some resolvers still reach Netlify, where admin is 404.
Keep the Netlify deployment and existing proxied DNS origin records for rollback.
Removing the two Worker routes reverts Cloudflare traffic to that Netlify origin.

Forms now fail rather than report success when D1 is unavailable; uploads validate
file signatures and clean up on failed DB inserts. PDF.js was upgraded to 4.10.38,
the matching worker is `public/pdf.worker.min.mjs`, and PDF eval is disabled.
`npm audit` returned zero vulnerabilities after dependency updates. Both languages,
admin entities, CSV exports, CRUD, auth protections, uploads and form writes were
smoke-tested on Cloudflare; settings, website text, PDF display and logout were
tested against an isolated local database. The browser automation environment
failed to start, so visual/mobile and browser PDF interaction still need checking.
Enquiry notification email and newsletter sending are not configured.

The steps below are historical; resources and routes have already been created.
Do not repeat resource creation or seeding on the existing database.

1. **Create resources**

   ```bash
   npx wrangler d1 create samvad
   npx wrangler r2 bucket create samvad-media
   ```

2. **Set the real D1 id** in `wrangler.toml` (`database_id = "..."`), keep the
   `DB` and `MEDIA` bindings.

3. **Apply schema + seed + migrations** (remote):

   ```bash
   npx wrangler d1 execute samvad --remote --file=db/schema.sql
   node db/seed.mjs > db/seed.sql
   npx wrangler d1 execute samvad --remote --file=db/seed.sql
   npx wrangler d1 execute samvad --remote --file=db/migrations/0003_merge_story_authors.sql
   ```

   (`db/seed.sql` is gitignored.)

4. **Set secrets/vars** (worker):

   ```bash
   npx wrangler secret put ADMIN_PASSWORD_HASH
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put ADMIN_USERNAME
   # optional email:
   npx wrangler secret put RESEND_API_KEY
   # vars: SITE_URL, NEXT_PUBLIC_SITE_URL, ENQUIRY_EMAIL_TO, ENQUIRY_EMAIL_FROM, STRICT_FORMS=1
   ```

5. **Deploy**

   ```bash
   npx opennextjs-cloudflare build
   npx opennextjs-cloudflare deploy
   ```

6. **Smoke test** on the `*.workers.dev` URL:
   - `/hi`, `/en`, all public pages
   - `/admin/login`, login, CRUD, upload, delete (R2 file removed)
   - contact form → row in `enquiries`
   - website text / site details change → public page
7. **Benchmark login CPU on the free plan.** PBKDF2 verify is ~42 ms locally,
   while free Workers allow ~10 ms CPU per request. If login fails with CPU
   limits, use a free workaround (lower PBKDF2 iterations or Cloudflare Access)
   — never upgrade to paid without the owner's approval.
8. **Domain cutover only after verification + owner approval.** Keep Netlify
   as rollback until then.

Free-plan limits to design for:
D1 500 MB/DB, 5 GB/account, 5M reads/day, 100k writes/day, 10 DBs;
R2 10 GB-month, 1M Class A, 10M Class B, free egress.

Worker size is comfortably inside the free limit (~4.5 MB raw / ~1.14 MB gzip
for the server handler at the time of writing).

---

## 12. Known gotchas

- `npm run build` can intermittently fail in `next/font` with
  `TypeError: Cannot read properties of null (reading '1')`. Just retry.
- Never commit `.env.local`, `.dev.vars`, `db/seed.sql`, or secrets.
- `wrangler.toml` points at the live test D1 database; use isolated local state for destructive tests.
- In `.dev.vars`, an escaped `\$` in the PBKDF2 hash breaks login. Keep `$`.
- D1 does not like very complex `LIKE`/`GLOB` patterns; media reference checks use
  `instr(column, ?) > 0` instead.
- `story_authors` is legacy/hidden. Edit team members in People.
- Built-in design images in `/public/images` are not in the media library; the
  library only tracks admin uploads to R2.
- The admin list/form must never show technical fields again (JSON/URL/ID/slug/order).

---

## 13. Verification checklist used locally

- Admin pages all return 200; `/admin/settings` is 404 (hidden).
- Public pages all return 200 (hi/en, stories, about, initiatives, magazine, pathshaala, contact).
- Auto slug: English + Hindi transliteration.
- Edit preserves slug; order decreases for new items; read time computed.
- Image upload → attach → public render → delete → R2 object gone + media row gone.
- Facts/profile/gallery editors round-trip.
- Issue id generated as `YYYY-qN`.
- Website text edit appears on multiple public pages; oversized text rejected.
- Field limits: 301-char title rejected, 300 accepted.
- Site details save and render (footer/contact/schema).
- Enquiry API: valid contact + initiative saved; invalid email/message rejected; honeypot ignored.
- Admin enquiry list shows email and phone.

---

## 14. Recent commits on `backend-wip`

```text
112261e feat(admin): show enquiry email and phone
d92ac2c feat(enquiries): one inbox for all forms + owner email
e8be093 refactor: manage story authors from People
f1ee4b4 refactor(admin): simplify profile section editor
6d32ec1 feat(admin): friendly editors, real uploads, limits and website-text parity
860b45a chore: remove unused import
39087a2 docs(plan): record worker size preflight for M9
b962bc5 docs: mark local D1/R2 smoke tests complete
d13f7bb fix(admin): apply field defaults, localize DB authors and clarify CSRF errors
b7f1158 docs(plan): record M1-M7 progress
03a1202 feat(public): read stories, people, initiatives, issues and media from D1
5b6dc3c feat(api): save/delete/upload/export/mark-read + R2 media proxy
```

---

## 15. Ground rules for continuing

1. Stay on the **free** Cloudflare plan.
2. Do not touch the sibling project `../naturalherbs` (or any other project).
3. Keep the public design/behaviour; only wire data.
4. No fabricated content or metrics.
5. Admin stays non-technical: no JSON/URL/ID/slug/order/position fields.
6. Preserve the existing bilingual shape `{hi,en}`.
7. Never commit secrets; never ask the owner for their Cloudflare password/token
   in chat — they must run `npx wrangler login` themselves.
8. Domain/DNS changes only with explicit owner approval.
9. Update `BACKEND-PLAN.md` and this file when a milestone changes.

## Admin team accounts

The existing environment-configured admin remains the owner. The owner can create, deactivate, reactivate, reset passwords and delete separate team accounts under Admin accounts. Team accounts retain the existing admin permissions except account management. Generated passwords are shown only once; only verifiers are stored. Account status and session version are checked on each authenticated request, and activity log entries use the individual username. Apply `db/migrations/0010_admin_users.sql` before deploying this feature.
