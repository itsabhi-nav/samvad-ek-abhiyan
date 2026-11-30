# Implementation Report — SEO / GEO / AEO

**Date:** 2026-12-01
**Build:** `next build` passes (Next.js 15, SSG for all public pages).

## 1. Technical SEO

| Task | Status | Where |
|---|---|---|
| Unique title + description per page | Completed | `lib/seo.js`, each page `generateMetadata` |
| Canonical URLs | Completed | `pageMetadata` |
| hreflang hi/en + **x-default** | Completed | `pageMetadata`, `sitemap.js` |
| Indexing directives (`max-image-preview`, `max-snippet`) | Completed | `pageMetadata` |
| Sitemap with lastmod, changefreq, priority, alternates | Completed | `app/sitemap.js` |
| robots.txt with AI/search crawler policy | Completed | `app/robots.js` |
| Web app manifest | Completed | `app/manifest.js` |
| `llms.txt` | Completed | `app/llms.txt/route.js` |
| 404 handling | Already present | `app/[lang]/not-found.jsx` |
| Permanent root→locale redirect (308) | Completed | `middleware.js` |
| Security headers + remove `X-Powered-By` | Completed | `next.config.mjs` |
| Wrong metadata titles on magazine/about/contact | Fixed | pages |
| `/_next/` accidentally blocked in robots | Fixed | `app/robots.js` |

## 2. On-page SEO

- Titles now render with brand template: `Page title | Samvad – Ek Abhiyaan`.
- H1 present on every public page (verified).
- Image `alt` added to: story cards, article hero, author avatar, next-story, initiative gallery, related initiatives, pathshaala thumbnails, topic tiles, hero mini cover, advertise gallery.
- Decorative images correctly keep `alt=""`.
- Internal linking already strong (related stories, next story, related initiatives, topics, nav).
- Breadcrumb **structured data** added on all major pages (no visual redesign).

## 3. Structured data (JSON-LD)

Implemented in `lib/schema.js`, rendered by `components/JsonLd.jsx`.

| Schema | Pages |
|---|---|
| `NewsMediaOrganization` | all pages (global) |
| `WebSite` | all pages (global) |
| `BreadcrumbList` | stories, initiatives, magazine, people, about, contact, advertise, credits, pathshaala |
| `NewsArticle` | every story |
| `Person` | every `/about/[slug]` |
| `CreativeWork` | every initiative |
| `PublicationIssue` (+ `Periodical`) | every magazine issue |
| `VideoObject` | each PathShaala video |
| `CollectionPage` (+ `ItemList`) | stories, initiatives, magazine |
| `AboutPage`, `ContactPage`, `WebPage` | about, contact, advertise, credits |

**Validation:** 234 JSON-LD blocks across 57 generated HTML pages parsed with `JSON.parse`; **0 errors, 0 `undefined` values**.

## 4. GEO (Generative Engine Optimization)

- `llms.txt` lists the publication, languages, key pages, latest stories, initiatives, issues, and contact details.
- `NewsMediaOrganization` exposes name, alternate name, address, phone, email, founding date, social profiles, and `knowsAbout`.
- AI/search crawlers explicitly allowed in `robots.txt` (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Applebot, DuckDuckBot, YandexBot).
- Training crawlers (GPTBot, ClaudeBot, CCBot, Google-Extended, anthropic-ai, Applebot-Extended) allowed by default; a single block in `robots.js` can flip them to disallow if the owner prefers.
- Content is server-rendered HTML, not client-only.

## 5. AEO (Answer Engine Optimization)

- Story and initiative pages lead with a direct excerpt before the body.
- PathShaala pages describe each lesson and duration.
- Structured data gives answer engines clean entities (author, dates, section, publisher).
- **Not done:** visible FAQ blocks. No genuine FAQ content existed, and inventing it would violate the no-fabrication rule. Recommended in `CONTENT-GAP-ANALYSIS.md`.

## 6. Performance

- Fonts already use `next/font` with `display: swap` and no preload for Devanagari.
- Hero background uses `fetchPriority="high"`; story hero uses `fetchPriority="high"`.
- Below-the-fold images use `loading="lazy"`.
- Images are already reasonably sized (largest ≈ 371 KB; `public/images` ≈ 6 MB total).
- **Not done:** converting images to WebP/AVIF or adopting `next/image` — would require visual QA and is left as a follow-up.

## 7. Analytics & verification

- `components/Analytics.jsx` loads GA4 only when `NEXT_PUBLIC_GA_ID` is set.
- Google/Bing verification meta tags render only when `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` are set.
- No account was connected (no credentials available). See manual tasks.

## 8. Files created

- `lib/schema.js`
- `components/JsonLd.jsx`
- `components/Analytics.jsx`
- `app/manifest.js`
- `app/llms.txt/route.js`
- `seo/*` (this folder)

## 9. Files modified

- `lib/seo.js` — metadata, canonical, hreflang, robots, OG/Twitter, article fields.
- `app/[lang]/layout.jsx` — global JSON-LD, analytics, verification, manifest, title template fix.
- `app/robots.js`, `app/sitemap.js`
- `app/[lang]/{stories,stories/[slug],initiatives,initiatives/[slug],magazine,magazine/[id],about,about/[slug],contact,advertise,credits,pathshaala}/page.jsx` — schema, alt text, title fixes.
- `components/{StoryCard,InitiativesBrowser,PathShaalaBrowser,TopicsBento,AuthorCard,Hero}.jsx` — alt text.
- `middleware.js` — 308 redirect.
- `next.config.mjs` — headers, `poweredByHeader: false`.
- `.env.example` — verification + analytics vars.

## 10. Validation performed

- `next build` — pass.
- JSON-LD parse — 234 blocks, 0 errors.
- Sitemap — valid XML with `xhtml:link` alternates.
- robots.txt — valid, `Host` + `Sitemap` present.
- llms.txt — generated.
- Titles — correct brand suffix verified on home, magazine, about, contact, story.
- Canonical/hreflang — verified on story page.

## 11. Not done / blocked

- Google Search Console, GA4, Bing Webmaster connection (needs account access).
- Rich Results Test / Lighthouse run (needs deployed URL).
- Visible FAQ blocks (no genuine FAQ content).
- `/topics/[id]` crawlable pages (new feature, needs content decision).
- Author profile pages for story bylines (needs bios).
- Image format conversion.
- Backlink outreach (needs human approval).
