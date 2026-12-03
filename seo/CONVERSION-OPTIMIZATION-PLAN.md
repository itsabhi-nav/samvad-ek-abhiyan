# Conversion Optimization Plan — Samvad – Ek Abhiyaan

**Date:** 2026-12-01

## 1. Primary conversions
1. Magazine subscription (name, email, phone, address, consent).
2. Contact / feedback enquiry.
3. Advertising / partnership enquiry.
4. Initiative collaboration enquiry.

## 2. Current funnel
- Organic landing → read story → subscribe strip / CTA band → form.
- Magazine page → issue → read/download → subscribe.
- Advertise page → WhatsApp / form.

## 3. Improvements (no redesign)
- **Measure first:** enable GA4 via `NEXT_PUBLIC_GA_ID`, mark form submits as conversions.
- **Subscribe strip placement:** already on stories and article end; add one contextual line to explainer pages.
- **Form clarity:** state exactly what subscribers receive and how often (already partly present).
- **Trust near forms:** show RNI registration and a real contact number.
- **Reduce friction:** keep the form short; show inline validation (already implemented).
- **Thank-you state:** confirm next steps ("You'll get the next issue by email").
- **Advertising page:** make rates/availability request one click (WhatsApp already).
- **Mobile:** verify forms and sticky CTAs on small screens.

## 4. Hypotheses to test (after traffic exists)
| Hypothesis | Metric | Test |
|---|---|---|
| A short value line above the form increases submits | submit rate | A/B copy |
| Showing "4 issues a year" near CTA increases subscriptions | subscribe rate | variant |
| Placing subscribe strip after the first section increases engagement | scroll → submit | placement test |

## 5. Do not
- Add pop-ups that block reading.
- Use fake urgency or fake subscriber counts.
- Ask for data you do not need.

## 6. Tracking plan
- GA4 events: `subscribe_submit`, `contact_submit`, `advertise_click`, `whatsapp_click`, `issue_download`.
- UTM links for social and partner traffic.
- Monthly review in `MONTHLY-SEO-REPORT-TEMPLATE.md`.
