import { getSiteUrl } from "@/lib/seo";

export default function robots() {
  const siteUrl = getSiteUrl();
  const base = siteUrl.origin;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
      // Search + answer-engine crawlers: explicitly allowed so content can be
      // discovered and cited by AI-powered search.
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "Claude-SearchBot",
          "Applebot",
          "DuckDuckBot",
          "YandexBot",
        ],
        allow: "/",
      },
      // Model-training crawlers: allowed by default. Flip to disallow if the
      // owner decides not to permit training use.
      {
        userAgent: ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "anthropic-ai", "Applebot-Extended"],
        allow: "/",
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: siteUrl.host,
  };
}
