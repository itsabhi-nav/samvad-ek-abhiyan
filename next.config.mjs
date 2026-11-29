/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Pin workspace root so Next doesn't pick up a stray parent lockfile.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  webpack: (config) => {
    // pdf.js optionally requires node-canvas; the browser build never needs it
    config.resolve.alias.canvas = false;
    return config;
  },
};
export default nextConfig;
