import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Minimal config: no incremental cache backend yet.
// When D1/R2 are enabled later, add an R2 incremental cache here if you use ISR.
export default defineCloudflareConfig();
