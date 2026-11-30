# SEO TASKS — updated 2026-12-01

Legend — Status: Completed · Partially completed · Recommended · Requires external access · Requires human approval · Not applicable
Priority: P0 (blocks indexing / high impact, low effort) → P3 (nice to have)

## Technical SEO

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T01 | 2 | Unique title + meta description per page | P0 | H | L | Completed | `lib/seo.js`, page `generateMetadata` | Brand template applied in root layout |
| T02 | 2 | Canonical URLs (self-referencing) | P0 | H | L | Completed | `lib/seo.js` | Verified live on story page |
| T03 | 2 | hreflang hi/en + reciprocal + x-default | P0 | H | L | Completed | `lib/seo.js`, `app/sitemap.js` | Verified in built HTML |
| T04 | 2 | XML sitemap with alternates + images | P0 | H | L | Completed | `app/sitemap.js` | 56 URLs, 38 image entries |
| T05 | 2 | Accurate lastmod only where known | P1 | M | L | Completed | `app/sitemap.js` | Only story dates emitted (18) |
| T06 | 2 | robots.txt valid + sitemap ref + AI policy | P0 | H | L | Completed | `app/robots.js` | Search + retrieval bots allowed |
| T07 | 2 | Web app manifest | P2 | L | L | Completed | `app/manifest.js` | |
| T08 | 2 | llms.txt | P2 | L | L | Completed | `app/llms.txt/route.js` | Optional convention, not a ranking signal |
| T09 | 2 | Permanent root→locale redirect (308) | P1 | M | L | Completed | `middleware.js` | |
| T10 | 2 | Custom 404 returns real 404 | P1 | M | L | Completed | `app/[lang]/not-found.jsx` | Verified live: HTTP 404 |
| T11 | 2 | Security headers + remove X-Powered-By | P1 | M | L | Completed | `next.config.mjs` | |
| T12 | 2 | Static asset caching headers | P2 | M | L | Completed | `next.config.mjs` | images/issues/documents |
| T13 | 2 | Faceted/query-param handling (no crawl trap) | P1 | M | L | Completed | canonical on `/stories` etc. | `?category=` canonicalises to base page |
| T14 | 2 | Staging/preview protection (noindex) | P2 | M | M | Completed | `netlify.toml` | `X-Robots-Tag: noindex` on preview/branch deploys; verify on next preview |
| T15 | 2 | www/non-www + trailing-slash consistency | P1 | M | L | Completed | Netlify primary domain | www → apex 301 verified |

## On-page SEO

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T20 | 2 | Single H1 per page | P0 | H | L | Completed | All pages | Verified |
| T21 | 2 | Fix wrong nav-index titles (magazine/about/contact) | P0 | H | L | Completed | page files | |
| T22 | 2 | Image alt text on content images | P1 | H | L | Completed | cards, heroes, galleries | Decorative images keep empty alt |
| T23 | 2 | Internal linking (related/next/topics/nav) | P1 | H | L | Completed | existing components | |
| T24 | 2 | Breadcrumb structured data | P1 | M | L | Completed | `lib/schema.js` | No visual redesign |
| T25 | 2 | Explicit image width/height | P2 | M | M | Partially completed | some `<img>` | Many rely on CSS aspect ratios |
| T26 | 2 | Modern image formats (WebP/AVIF) | P2 | M | H | Recommended | — | Needs visual QA; see OWNER-ACTIONS |

## Structured data

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T30 | 2 | Organization + WebSite (global) | P0 | H | L | Completed | `lib/schema.js` | NewsMediaOrganization |
| T31 | 2 | NewsArticle per story | P0 | H | L | Completed | story page | |
| T32 | 2 | Person per profile | P1 | M | L | Completed | about/[slug] | |
| T33 | 2 | CreativeWork per initiative | P1 | M | L | Completed | initiatives/[slug] | |
| T34 | 2 | PublicationIssue per issue | P1 | M | L | Completed | magazine/[id] | |
| T35 | 2 | VideoObject per lesson | P1 | M | L | Completed | pathshaala | 14 video nodes |
| T36 | 2 | CollectionPage + ItemList | P1 | M | L | Completed | stories/initiatives/magazine | |
| T37 | 2 | FAQPage | P2 | M | M | Not applicable | — | No genuine FAQ content; inventing it is not allowed |
| T38 | 2 | HowTo (PathShaala steps) | P2 | M | M | Recommended | content `pathshaalaPage.how` exists but is not rendered | Add visible steps first, then schema |
| T39 | 2 | JSON-LD validation | P0 | H | L | Completed | build output | 234 blocks, 0 errors, 0 undefined |

## GEO / AEO

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T40 | 2 | Entity clarity (name, address, sameAs, knowsAbout) | P1 | H | L | Completed | `lib/schema.js` | |
| T41 | 2 | AI crawler policy (search/retrieval vs training) | P1 | M | L | Completed | `app/robots.js` | Training allowed by default; owner can flip |
| T42 | 2 | Server-rendered content (not client-only) | P0 | H | L | Completed | SSG | Verified in raw HTML |
| T43 | 2 | Question-style headings / direct answers | P2 | M | H | Recommended | — | Editorial work, per content calendar |

## E-E-A-T / trust

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T50 | 2 | About page + team profiles | P1 | H | L | Completed | `/about`, `/about/[slug]` | |
| T51 | 2 | Contact details + RNI registration | P1 | M | L | Completed | `/contact`, footer | |
| T52 | 2 | Privacy policy page | P1 | M | M | Requires human approval | — | Legal text; owner must approve |
| T53 | 2 | Terms page | P2 | M | M | Requires human approval | — | Legal text; owner must approve |
| T54 | 2 | Editorial policy / corrections policy | P2 | M | M | Requires human approval | — | Editorial decision |

## Local SEO

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T60 | 2 | Consistent NAP | P1 | M | L | Completed | `lib/content.js`, schema | Address/phone/email match |
| T61 | 2 | Google Business Profile | P1 | M | M | Requires external access | — | See OWNER-ACTIONS |
| T62 | 2 | Map embed on contact | P3 | L | L | Recommended | contact page has Maps link | |
| T63 | 2 | LocalBusiness schema | P3 | L | L | Not applicable | — | NewsMediaOrganization already carries address; avoids duplicate entity |

## Analytics / integrations

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T70 | 2 | GA4 loader (env-gated) | P1 | H | L | Completed | `components/Analytics.jsx` | Loads only if `NEXT_PUBLIC_GA_ID` |
| T71 | 2 | Conversion/event tracking | P1 | H | L | Completed | `lib/analytics.js`, `components/AnalyticsEvents.jsx`, `SubscribeForm` | subscribe/contact/whatsapp/download/credit |
| T72 | 2 | Search Console verification support | P0 | H | L | Completed | layout `verification` | DNS TXT already present |
| T73 | 2 | Bing verification support | P1 | M | L | Completed | layout `verification` | `BING_SITE_VERIFICATION` |
| T74 | 2 | Connect GA4 property | P1 | H | L | Requires external access | — | Owner provides `G-XXXX` |
| T75 | 2 | Consent handling for analytics | P2 | M | M | Recommended | — | Depends on jurisdiction/legal review |

## Validation

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T80 | 2 | Production build passes | P0 | H | L | Completed | `next build` | Exit 0 |
| T81 | 2 | Type-check | P0 | H | L | Completed | `next build` | JS project, no separate tsc |
| T82 | 2 | Lint | P1 | M | L | Not applicable | — | No lint script in `package.json` |
| T83 | 2 | JSON-LD parse validation | P0 | H | L | Completed | 234 blocks | 0 errors |
| T84 | 2 | Sitemap/robots validation | P0 | H | L | Completed | live fetch | 56 URLs, Host + Sitemap |
| T85 | 2 | Broken-link / status check | P1 | H | M | Completed | live crawl | All sitemap URLs 200 |
| T86 | 2 | Redirect-chain check | P1 | M | L | Completed | live fetch | `/`→`/en`, www→apex (single hop) |
| T87 | 2 | Metadata uniqueness + length check | P1 | M | L | Completed | build output | See IMPLEMENTATION-REPORT |
| T88 | 2 | Lighthouse / CWV | P2 | M | M | Requires external access | — | Needs live run / CrUX data |

## Stage 3 growth

| ID | Stage | Task | Priority | Impact | Effort | Status | Evidence / files | Notes |
|---|---|---|---|---|---|---|---|---|
| T90 | 3 | Backlink opportunities | P2 | M | M | Completed | `seo/BACKLINK-OPPORTUNITIES.md` | Research only, no outreach |
| T91 | 3 | Content calendar | P1 | H | M | Completed | `seo/CONTENT-CALENDAR.md` | |
| T92 | 3 | Monthly report template | P2 | M | L | Completed | `seo/MONTHLY-SEO-REPORT-TEMPLATE.md` | |
| T93 | 3 | Competitor monitoring | P2 | M | L | Completed | `seo/COMPETITOR-MONITORING.md` | |
| T94 | 3 | Conversion optimization plan | P2 | M | L | Completed | `seo/CONVERSION-OPTIMIZATION-PLAN.md` | |
| T95 | 3 | Growth strategy (final) | P1 | H | M | Completed | `seo/SEO-GROWTH-STRATEGY.md` | Includes reputation + AI visibility + cadence |
| T96 | 3 | Backlink outreach execution | P3 | M | H | Requires human approval | — | No outreach sent |
