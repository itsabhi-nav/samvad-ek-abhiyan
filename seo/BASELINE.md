# Baseline — Samvad – Ek Abhiyaan

**Captured:** 2026-12-01
**Framework:** Next.js 15 (App Router), React 19, SSG for all public pages
**Hosting:** Netlify (`tranquil-pavlova-7677d2`), production domain `https://samvadabhiyaan.com`
**DNS:** Netlify DNS (`dns1–4.p04.nsone.net`); Google verification TXT present

## Pre-change state (before this SEO work)

| Area | State |
|---|---|
| Structured data (JSON-LD) | None |
| sitemap.xml | Generated, no priority/changefreq/lastmod, no images, no alternates |
| robots.txt | Basic; no AI/search-bot policy |
| llms.txt / manifest | Absent |
| Canonical / hreflang | Present but no `x-default` |
| Metadata titles | Wrong on `/magazine`, `/about`, `/contact` (used `t.nav[1..3]` after nav reorder) |
| Image alt text | Empty on story cards, article heroes, initiative galleries, author avatars |
| Root redirect | 307 (temporary) |
| Security headers | None; `X-Powered-By` exposed |
| Analytics | None |
| Indexing directives | Default only |

## Post-change measured state

| Check | Result |
|---|---|
| `next build` | Pass (exit 0) |
| HTML pages generated | 57 |
| JSON-LD blocks | 234, parsed with `JSON.parse`, 0 errors, 0 `undefined` |
| Schema types | NewsMediaOrganization, WebSite, BreadcrumbList, NewsArticle, Person, CreativeWork, PublicationIssue, VideoObject, CollectionPage, WebPage, AboutPage, ContactPage |
| sitemap.xml | 56 URLs, `xhtml:link` alternates, 38 image entries, 18 real lastmod |
| robots.txt | Valid; `Host` + `Sitemap`; search + retrieval bots allowed |
| llms.txt | Generated |
| manifest.webmanifest | Generated |
| Canonical (live) | `https://samvadabhiyaan.com/...` |
| hreflang (live) | hi / en / x-default |
| Root redirect | 308 → `/en` |
| www → apex | 301 → `https://samvadabhiyaan.com/` |
| 404 | Real HTTP 404 on unknown localized paths |
| Titles | Brand template `Page | Samvad – Ek Abhiyaan` |

## Known pre-existing issues (not caused by this work)

- Netlify build log shows a workspace-root warning (multiple lockfiles).
- No lint script in `package.json`.
- Images are not converted to WebP/AVIF.
- No privacy/terms pages.
- Stale `2.57.91.91` (old Hostinger parking IP) may linger in some DNS caches until TTL expiry; authoritative Netlify DNS is correct.

## Tooling limitations

- No Search Console, GA4, Bing, Ahrefs/Semrush, Lighthouse CI or CrUX access.
- All keyword volumes, difficulty, traffic and backlink figures are `UNAVAILABLE`.
