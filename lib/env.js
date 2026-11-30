// Single source of truth for the site's public URL.
//
// Set SITE_URL in ONE place:
//   - local:  .env.local
//   - Netlify: Site settings -> Environment variables
//
// Everything follows automatically: canonical, hreflang, OpenGraph/Twitter,
// sitemap.xml, robots.txt and share links.
//
// NEXT_PUBLIC_SITE_URL is optional; set it only if a client component ever
// needs the URL in the browser. Server-side code uses SITE_URL.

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
