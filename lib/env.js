// Env-driven public config. NO domain/URL is hardcoded anywhere in the app.
//
// Where to set these (any one works, first match wins):
//   - Local dev / build : .env.local
//   - Worker runtime    : Cloudflare dashboard -> Worker -> Settings -> Variables
//   - Local wrangler dev: .dev.vars
//   - Netlify           : Site settings -> Environment variables
//
// SITE_URL is required for correct canonical URLs / sitemap / OG tags.
// NEXT_PUBLIC_SITE_URL is the same value but also exposed to the browser.

const DEV_FALLBACK = "http://localhost:3000";

export function envSiteUrl() {
  const raw = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    ""
  ).trim();

  if (!raw && process.env.NODE_ENV === "production") {
    console.warn(
      "[env] SITE_URL is not set. Canonical URLs, sitemap and social previews will use localhost. Set SITE_URL to your public domain."
    );
  }

  return (raw || DEV_FALLBACK).replace(/\/+$/, "");
}

export function envCodewizardUrl() {
  return (
    process.env.NEXT_PUBLIC_CODEWIZARD_URL ||
    process.env.CODEWIZARD_URL ||
    ""
  ).trim();
}
