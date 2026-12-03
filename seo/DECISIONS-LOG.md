# Decisions Log — Samvad – Ek Abhiyaan

**Started:** 2026-12-01

Every assumption, default and judgment call made during the SEO work is recorded here.

## Research tier

- **Tier B** was used for qualitative findings (live web access available for fetching the site and its DNS, but no Search Console, GA4, Bing, or keyword-tool credentials). Search volume, difficulty, CPC, traffic and backlink counts are therefore `UNAVAILABLE`. No estimate is presented as verified.

## Defaults applied (owner did not need to answer)

| # | Decision | Default chosen | Reason |
|---|---|---|---|
| D1 | Site URL source | `SITE_URL` env, single source of truth (`lib/env.js`) | Avoid hardcoded domains; one change updates canonical, sitemap, OG |
| D2 | Production domain | `https://samvadabhiyaan.com` | Confirmed by owner |
| D3 | Default locale for `x-default` | English (`/en`) | English is the broader-reach default; Hindi remains first-class |
| D4 | Root redirect | 308 permanent to `/en` | Preserves link equity; 307 was temporary |
| D5 | AI crawler policy | Allow search + retrieval bots; allow training bots by default | No owner preference given; documented as reversible in `app/robots.js` |
| D6 | llms.txt | Added, marked optional | No ranking/indexing claim made |
| D7 | FAQ content | Not added | No genuine FAQ content existed; inventing it violates the no-fabrication rule |
| D8 | HowTo schema | Not added | The step content exists in `content.js` but is not rendered on the page, so schema would mismatch visible content |
| D9 | Privacy/Terms pages | Not created | Legal text needs owner/legal approval; templated in OWNER-ACTIONS |
| D10 | LocalBusiness schema | Not added as a separate node | `NewsMediaOrganization` already carries the real address; avoids duplicate entities |
| D11 | URL structure | Unchanged | Live site; changing slugs risks ranking loss without approval |
| D12 | Images → WebP/AVIF | Deferred | Needs visual QA; recorded as Recommended |
| D13 | Sitemap lastmod | Emitted only for stories (real dates) | Fabricated dates are avoided per spec |
| D14 | Sitemap images | Added for stories, initiatives, people, issues | Real, page-relevant images only |
| D15 | Analytics | GA4 only, env-gated; no GTM | Keep it light; loads nothing without an ID |
| D16 | Consent handling | Not implemented | Requires legal review per jurisdiction (DPDP/GDPR) |
| D17 | Staging protection | Documented, not automated | Netlify preview noindex needs account-level config |
| D18 | Branching | Work committed directly to `main` at owner's request | Owner explicitly asked for no branches |

## Open items needing owner input

- Real GA4 measurement ID.
- Google/Bing verification tokens (Google DNS TXT already present).
- Privacy policy and Terms approval.
- Whether model-training crawlers should stay allowed.
- Author bios for all bylines (currently team + founder profiles only).
- Approval for any backlink outreach.
