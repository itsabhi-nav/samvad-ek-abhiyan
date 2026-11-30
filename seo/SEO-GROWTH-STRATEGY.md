# SEO Growth Strategy — Samvad – Ek Abhiyaan

**Status:** FINAL (supersedes the Stage 1 draft)
**Date:** 2026-12-01

## 1. Position
Samvad is not a general news site. It is a **bilingual, field-grounded publication on Indian democracy**, with a real 10-year archive and named editors. The strategy is topical authority, not volume.

## 2. Three pillars
1. **Explainer authority** — own the plain-language explanations of Parliament and Panchayati Raj in Hindi and English.
2. **Archive value** — make every magazine issue and story permanently discoverable.
3. **Trust signals** — real authors, real address, real registration, transparent editorial/advertising separation.

## 3. 90-day plan

### Weeks 1–2 (technical foundation — done in code)
- Structured data, sitemap, robots, llms.txt, manifest, hreflang x-default, canonical, image alt, analytics hooks.
- Validate with Rich Results Test and Search Console.

### Weeks 3–6 (content foundation)
- Publish 4 explainer hubs: Gram Sabha, 73rd Amendment, How Parliament works, Bills vs Acts.
- Create `/topics/[id]` crawlable pages.
- Add author profile pages for all bylines.

### Weeks 7–10 (depth + AEO)
- Publish 6 how-to guides and a bilingual glossary.
- Add visible FAQ blocks where genuinely useful.
- Add internal links from every story to the relevant explainer hub.

### Weeks 11–13 (authority)
- Pitch 3 guest columns to policy outlets.
- Submit to legitimate directories and university resource pages.
- Publish one original data piece (e.g. attendance/participation trends) with sources.

## 4. Measurement
- Search Console: impressions, clicks, CTR, position, indexed pages.
- GA4 (optional env hook already added): organic sessions, subscriptions, enquiries.
- Monthly review using `MONTHLY-SEO-REPORT-TEMPLATE.md`.

## 5. Guardrails
- No purchased links, PBNs, or mass directory spam.
- No fabricated reviews, ratings, or credentials.
- No doorway pages or fake locations.
- Preserve design and editorial voice.

## 6. Realistic expectations
SEO is compounding. Expect indexing within days, early impressions within weeks, and meaningful organic traffic over 3–6 months of consistent publishing. No one can guarantee rankings.

## 7. Reputation and review strategy
- Ask real readers, partners and contributors for genuine reviews/mentions only after a real interaction. No incentives for positive reviews, no fabricated reviews.
- Keep brand NAP and description identical across Google Business Profile, social profiles and directories.
- Monitor brand mentions (Google Alerts for "Samvad Ek Abhiyaan", "संवाद एक अभियान", "Samvad Bilaspur"). Respond to feedback honestly; correct errors publicly.
- Do not invent ratings, awards or testimonials. If none exist, leave them out.

## 8. AI search visibility monitoring
AI answer engines do not expose ranking data. Measure only what is observable:
- **Referral traffic:** GA4 → Traffic acquisition → filter referrers containing `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com`, `claude.ai`.
- **Fixed prompt set (run monthly):** e.g. "What is Samvad Ek Abhiyaan?", "Which Hindi magazine covers panchayati raj?", "Explain the Gram Sabha". Record whether Samvad is mentioned/cited and whether the facts are correct.
- **Brand mention tracking:** manual search of the brand name plus a key topic.
- **Consistency check:** name, address, phone, founding year and description should match the site and schema.
- Separate measured data (analytics) from manual observation (prompt tests). Never claim access to private AI ranking data.

## 9. Ongoing cadence
- **Weekly:** indexing problems, broken links, deploy status, major performance changes, new opportunities.
- **Monthly:** Search Console queries/pages/CTR/position, keyword movement, content refresh list, conversions, competitor changes, AI prompt check.
- **Quarterly:** full SEO audit, keyword strategy review, backlink quality review, content coverage review, schema review, strategy update.
- Adjust cadence to team capacity; consistency matters more than volume.

## 10. What is measured vs planned
- **Measured:** build status, JSON-LD validity, sitemap/robots validity, live HTTP status, canonical/hreflang presence.
- **Planned / pending:** rankings, traffic, impressions, backlinks, conversions — all `UNAVAILABLE` until Search Console and GA4 are connected and have accumulated data.
