import app from "./.open-next/worker.js";
import { SITE_IMAGES } from "./lib/site-images.js";
import { processNewsletter, processNewsletterQueue } from "./lib/newsletter-worker.mjs";
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

// Cache anonymous HTML briefly at each Cloudflare location. Admin, APIs, cookies,
// Next.js navigation requests and query strings always reach the application.
const TTL = 30;
const siteImages = new Set(SITE_IMAGES);
let imageSettings = { expires: 0, values: {} };
async function imageResponse(request, env) {
  const path = new URL(request.url).pathname;
  if (!siteImages.has(path) || !["GET", "HEAD"].includes(request.method)) return null;
  try {
    if (Date.now() >= imageSettings.expires) {
      try {
        const row = await env.DB.prepare("SELECT value FROM site_settings WHERE key = ?").bind("siteImageOverrides").first();
        let values = {};
        try { values = JSON.parse(row?.value || "{}"); } catch { /* Use original images. */ }
        imageSettings = { expires: Date.now() + 30000, values: values && typeof values === "object" ? values : {} };
      } catch (error) { console.warn("[site-images] settings unavailable", error?.message || error); }
    }
    const override = imageSettings.values[path];
    if (typeof override === "string" && /^\/api\/media\/uploads\/[a-zA-Z0-9/._-]+$/.test(override)) {
      return new Response(null, { status: 302, headers: { Location: override, "Cache-Control": "public, max-age=30" } });
    }
    const object = await env.MEDIA.get(`samvad-legacy-20261205/${path.slice("/images/".length)}`);
    if (object) {
      const headers = new Headers({ "Cache-Control": "public, max-age=30", "X-Content-Type-Options": "nosniff" });
      object.writeHttpMetadata(headers);
      headers.set("Content-Length", String(object.size));
      headers.set("X-Samvad-Image-Source", "r2");
      return new Response(request.method === "HEAD" ? null : object.body, { headers });
    }
  } catch (error) { console.warn("[site-images] storage unavailable", error?.message || error); }
  // Allow an asset fallback in local or older deployments where one exists.
  return env.ASSETS.fetch(request);
}
function cacheable(request) {
  const url = new URL(request.url);
  return request.method === "GET" && /^\/(?:hi|en)(?:\/[^.]*)?$/.test(url.pathname)
    && !url.search && !request.headers.has("cookie") && !request.headers.has("authorization")
    && !request.headers.has("rsc") && !request.headers.has("next-router-state-tree")
    && !request.headers.has("next-router-prefetch") && !request.headers.has("next-router-segment-prefetch")
    && !request.headers.has("x-middleware-prefetch") && !request.headers.has("next-url")
    && (request.headers.get("accept") || "").includes("text/html");
}

export default {
  async queue(batch, env) {
    await processNewsletterQueue(batch, env);
  },
  async scheduled(event, env, ctx) {
    // Cloudflare may continue delivering the previous one-minute trigger while
    // cron changes propagate. Ignore it so the five-minute limit is respected.
    if (event.cron !== "*/5 * * * *") return;
    ctx.waitUntil(processNewsletter(env));
  },
  async fetch(request, env, ctx) {
    const image = await imageResponse(request, env);
    if (image) return image;
    if (!cacheable(request) || !globalThis.caches?.default) return app.fetch(request, env, ctx);
    const cache = caches.default;
    const key = new Request(request.url, { method: "GET" });
    try {
      const hit = await cache.match(key);
      if (hit) {
        const headers = new Headers(hit.headers);
        const original = headers.get("x-samvad-original-cache-control");
        headers.delete("x-samvad-original-cache-control");
        if (original) headers.set("cache-control", original);
        else headers.delete("cache-control");
        headers.set("x-samvad-cache", "HIT");
        return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers });
      }
    } catch (error) { console.warn("[page-cache] read failed", error?.message || error); }

    const response = await app.fetch(request, env, ctx);
    if (response.status === 200 && !response.headers.has("set-cookie") &&
        (response.headers.get("content-type") || "").includes("text/html")) {
      const headers = new Headers(response.headers);
      headers.set("x-samvad-original-cache-control", headers.get("cache-control") || "");
      headers.set("cache-control", `public, max-age=${TTL}`);
      const copy = new Response(response.clone().body, { status: response.status, headers });
      ctx.waitUntil(cache.put(key, copy).catch((error) => console.warn("[page-cache] write failed", error?.message || error)));
    }
    return response;
  },
};
