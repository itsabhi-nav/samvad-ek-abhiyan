# Content Gap Analysis — Samvad – Ek Abhiyaan

**Date:** 2026-12-01

## 1. What exists today
- 9 stories across 6 categories (Constitution & Parliament, Policy & Governance, Panchayat Raj, Farms & Villages, People & Education, Environment).
- 2 magazine issues with PDFs and page previews.
- 2 initiatives (PRIDIP, Parliament & parliamentary system).
- 7 PathShaala videos across 4 categories.
- 6 people profiles (founder + team).
- About, Advertise, Contact, Credits.

## 2. Gaps, ranked by value

### High value (build first)
1. **Panchayati Raj explainer hub** — one canonical page linking to: what is a gram sabha, 73rd Amendment, gram panchayat vs gram sabha, panchayat funds, social audit.
2. **Parliament explainer hub** — question hour, zero hour, bills vs acts, parliamentary committees, budget process, no-confidence motion.
3. **Glossary of civic terms** (bilingual) — 40–60 terms with one-line definitions; strong AEO/GEO asset.
4. **Author pages for story authors** — currently `/about` covers people, but story authors like Anil Atri and Dhananjay Singh should have crawlable profile pages linked from articles.
5. **Topic landing pages** — `/stories?topic=` exists as a query filter but is not a crawlable, indexable URL. Create `/topics/[id]` pages.

### Medium value
6. **"How to" guides** — how to attend a gram sabha, how to file an RTI, how to read a budget.
7. **Issue archive index** — every issue with title, period, contents, PDF.
8. **Series pages** — e.g. "Constitution at 75", "Panchayat Raj 2.0".
9. **FAQ blocks** on subscription, advertising, and magazine delivery (with FAQPage schema only where visible).
10. **Local page** — "Hindi magazine in Bilaspur / Chhattisgarh" with real address and history.

### Lower value (only if capacity allows)
11. Interviews with panchayat representatives.
12. Data stories from public datasets.
13. Downloadable teaching packs for schools.

## 3. Content quality requirements
- Every explainer must cite primary sources (Constitution articles, official reports).
- No AI-generated filler; authors must be real and named.
- Each page: one clear question in the H1, a direct answer in the first paragraph, then depth.
- Bilingual parity: publish Hindi and English together where possible.

## 4. Cannibalization risks
- Do not create separate pages for near-identical queries (e.g. "gram sabha kya hai" and "gram sabha meaning"). Consolidate into one page with sections.
- Keep `/stories?topic=` as a filter, and make `/topics/[id]` the canonical crawlable page.

## 5. Success signals to track
- Indexed pages in Search Console.
- Queries per explainer page.
- Scroll depth / time on page (GA4, once enabled).
- Subscriptions attributed to organic landings.
