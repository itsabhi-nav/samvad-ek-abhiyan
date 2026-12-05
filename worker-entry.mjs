import app from "./.open-next/worker.js";
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

// Cache anonymous HTML briefly at each Cloudflare location. Admin, APIs, cookies,
// Next.js navigation requests and query strings always reach the application.
const TTL = 30;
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
  async fetch(request, env, ctx) {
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
