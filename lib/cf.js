// Safe Cloudflare context access.
//
// On Cloudflare Workers/Pages (OpenNext), `getCloudflareContext()` exposes the bindings
// (`env.DB`, `env.MEDIA`, ...). In `next dev`, `initOpenNextCloudflareForDev()` (called in
// next.config.mjs) makes the same context available through wrangler.
//
// This wrapper never throws: during builds/SSG or before D1/R2 exist, it falls back to
// `process.env` so the app keeps rendering with static content.

export async function cfContext() {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    // `async: true` is required in SSG/dev; sync mode throws in static routes.
    return await getCloudflareContext({ async: true });
  } catch {
    return {
      env: (typeof process !== "undefined" ? process.env : {}) || {},
      cf: {},
      ctx: {},
    };
  }
}

export async function cfEnv() {
  const ctx = await cfContext();
  return ctx.env || {};
}

export async function getDB() {
  const env = await cfEnv();
  return env.DB || globalThis.__D1__ || null;
}

export async function getMEDIA() {
  const env = await cfEnv();
  return env.MEDIA || null;
}
