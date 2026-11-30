# SEO Research — Samvad – Ek Abhiyaan

**Research date:** 2026-12-01
**Method:** Full codebase inspection + on-site content analysis. No paid keyword tools, Search Console, or Analytics access was available, so all search-volume/difficulty figures are marked **n/a (not available)**. Nothing below is invented.

## 1. Business discovery

| Item | Finding |
|---|---|
| Name | Samvad – Ek Abhiyaan (संवाद – एक अभियान) |
| Type | Independent quarterly magazine + civic platform |
| Languages | Hindi (`/hi`) and English (`/en`) |
| Location | Dev Bhawan, Rajiv Vihar, Loyola School Road, Lingiyadih, Bilaspur, Chhattisgarh 495006, India |
| RNI | CHHBIL/2014/60298 |
| Founded | 2014 (campaign roots since 1997) |
| Contact | info@samvadabhiyaan.com, +91 90393 07891 |
| Model | Subscriptions, magazine advertising, partnerships/CSR, initiative collaboration |
| Editorial focus | Constitution, Parliament, Panchayati Raj, public policy, rural India, environment, women & education |

### Products / sections
- **Stories** — reportage and commentary (`/stories`, 9 seeded articles, 6 topic categories).
- **Magazine** — quarterly issues with PDF + page previews (`/magazine`).
- **Initiatives** — PRIDIP digital panchayat programme, Parliament & parliamentary system (`/initiatives`).
- **Panchayat PathShaala** — video lessons (`/pathshaala`).
- **About / team** — founder and editorial team profiles (`/about`).
- **Advertise** — advertising and partnership enquiries (`/advertise`).
- **Contact / subscribe** — enquiries and subscriber signup (`/contact`).

### Audience
Civic-minded Hindi/English readers in India; panchayat representatives and officials; students and researchers of polity; policymakers and NGOs; readers in Chhattisgarh and Hindi belt; diaspora readers interested in Indian democracy.

### Conversion goals
1. Magazine subscription (primary).
2. Contact / story tip / feedback.
3. Advertising and partnership enquiry.
4. Initiative collaboration / volunteering.

### Current SEO implementation (before this work)
- Per-page `title` + `description`, canonical, hi/en hreflang, OG + Twitter.
- `sitemap.xml` and `robots.txt` via Next metadata routes.
- SSG for all public pages, semantic H1 on every page.
- **Missing:** structured data, `llms.txt`, manifest, x-default hreflang, AI-crawler policy, analytics hooks, image alt text on most content images, sitemap priorities/lastmod.

### Technical weaknesses found
- No JSON-LD at all (Organization, Article, Person, Video, Breadcrumb).
- Wrong metadata titles on `/magazine`, `/about`, `/contact` (used `t.nav[1..3]` after nav was reordered).
- Empty `alt` on story cards, article heroes, initiative galleries, author avatars.
- `robots.txt` had no AI/search-bot policy.
- `/_next/` was blocked in an early draft (removed — it breaks rendering).
- Root `/` redirect used 307 (changed to 308).

## 2. Search intent by section

| Section | Intent |
|---|---|
| Stories | Informational (explainers, analysis) |
| Magazine | Navigational + transactional (read/subscribe) |
| Initiatives | Informational + commercial investigation (partnership) |
| PathShaala | Informational / educational (how-to, definitions) |
| About | Navigational + trust (E-E-A-T) |
| Advertise | Commercial (rates, audience, placement) |
| Contact | Navigational / transactional |

## 3. Limitations
- No Google Search Console, GA4, Bing Webmaster, or Ahrefs/Semrush access → no impressions, clicks, positions, volumes, difficulty, or backlink counts.
- No competitor traffic or ranking data was available; competitor analysis is structural only.
- All recommendations are based on site content, information architecture, and standard SEO practice.
