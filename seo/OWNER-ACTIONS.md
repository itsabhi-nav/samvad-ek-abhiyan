# Owner Actions — Samvad – Ek Abhiyaan

**Date:** 2026-12-01
These steps need account access or human approval. Nothing here is claimed as done.

## 1. Google Search Console (P0)

DNS TXT is already in Netlify DNS, so verification is instant.

1. Open [search.google.com/search-console](https://search.google.com/search-console).
2. **Add property → Domain → `samvadabhiyaan.com`** → **Verify** (TXT already present).
3. **Indexing → Sitemaps →** submit `sitemap.xml`.
4. **URL Inspection →** request indexing for:
   - `https://samvadabhiyaan.com/en`
   - `https://samvadabhiyaan.com/hi`
   - `https://samvadabhiyaan.com/en/stories`
   - `https://samvadabhiyaan.com/en/magazine`
   - `https://samvadabhiyaan.com/en/pathshaala`
5. After 2–3 days check: **Pages**, **Sitemaps**, **Enhancements → Breadcrumbs / Articles**, **Core Web Vitals**.
6. Optional: add `GOOGLE_SITE_VERIFICATION` in Netlify env if you also want the meta-tag method.

## 2. Bing Webmaster Tools (P1)

1. Open [bing.com/webmasters](https://www.bing.com/webmasters).
2. **Import from Google Search Console** (one click copies verification + sitemap).
3. Optional: set `BING_SITE_VERIFICATION` in Netlify env.

## 3. Google Analytics 4 (P1)

1. Create a GA4 property and copy the Measurement ID (`G-XXXXXXXXXX`).
2. Netlify → Site settings → Environment variables → add:
   - `NEXT_PUBLIC_GA_ID = G-XXXXXXXXXX`
3. Redeploy. Events already wired: `subscribe_submit`, `contact_submit`, `whatsapp_click`, `download`, `credit_click`.
4. Mark `subscribe_submit` and `contact_submit` as conversions in GA4.
5. Add a consent step if your legal review requires it (DPDP/GDPR).

## 4. Google Business Profile (P1 — local)

1. Create/claim a profile for **Samvad – Ek Abhiyaan**, Bilaspur.
2. Use the exact NAP already on the site:
   - Dev Bhawan, Rajiv Vihar, Loyola School Road, Lingiyadih, Bilaspur, Chhattisgarh 495006
   - +91 90393 07891 · info@samvadabhiyaan.com
3. Add the website `https://samvadabhiyaan.com`, hours, and real photos.
4. Keep NAP identical everywhere (site, GBP, directories).

## 5. Legal pages — Requires approval (P1)

Create and approve accurate **Privacy Policy** and **Terms** pages. Suggested outline for Privacy:
- What the subscribe/contact form collects (name, email, phone, address, message).
- Why it is collected (subscription fulfilment, enquiries).
- Who can access it and how long it is kept.
- How to request correction/deletion (contact email).
- Analytics (only if GA4 is enabled) and cookies.
- Effective date and contact.

Do not publish legal text without owner/legal review.

## 6. Content work (P1–P2)

- **Author bios** for every byline (currently founder + team profiles exist).
- **Crawlable topic pages** `/topics/[id]` instead of only `?category=` filters.
- **FAQ blocks** only where genuine questions exist (then add FAQPage schema).
- **PathShaala "how to use" steps** are in `content.js` but not rendered; render them, then add HowTo schema.
- **Explainers**: Gram Sabha, 73rd Amendment, How a Bill becomes an Act (see CONTENT-CALENDAR).

## 7. Images (P2)

- Convert large JPEGs to WebP/AVIF with fallbacks; add explicit width/height where missing.
- Largest current image ≈ 371 KB; `public/images` ≈ 6 MB.

## 8. Staging / deploy-preview protection (P2 — optional)

Netlify deploy previews (`*.netlify.app`) can be indexed. If you want them protected, add to `netlify.toml`:

```toml
[context.deploy-preview]
  [[context.deploy-preview.headers]]
    for = "/*"
    [context.deploy-preview.headers.values]
      X-Robots-Tag = "noindex"
```

Test on a preview deploy before relying on it. Production must stay indexable.

## 9. Backlinks / digital PR (P3 — approval required)

See `seo/BACKLINK-OPPORTUNITIES.md`. No outreach has been sent. Approve targets before contacting anyone. Never buy links.

## 10. Monitoring cadence

- **Weekly:** indexing errors, broken links, deploy status.
- **Monthly:** Search Console queries/pages, CTR, CWV, conversions, competitor changes.
- **Quarterly:** full audit, keyword review, content refresh, backlink review.
- Use `seo/MONTHLY-SEO-REPORT-TEMPLATE.md`; never fill unavailable metrics — write `n/a`.
