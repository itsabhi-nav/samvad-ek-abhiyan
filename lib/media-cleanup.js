// Remove uploaded files that are no longer used by any content row.
//
// Images and PDFs live in R2 and are also listed in the `media` table. When an
// editor deletes a story/initiative (or replaces a photo), we delete the old R2
// object and its media row only if nothing else still points at it.

import { qFirst, qRun } from "./db";
import { cfEnv, getMEDIA } from "./cf";

const REFS = [
  { table: "stories", column: "image", json: false },
  { table: "story_categories", column: "image", json: false },
  { table: "story_authors", column: "photo", json: false },
  { table: "people", column: "photo", json: false },
  { table: "initiatives", column: "image", json: false },
  { table: "initiatives", column: "gallery", json: true },
  { table: "issues", column: "cover", json: false },
  { table: "issues", column: "pdf", json: false },
  { table: "site_settings", column: "value", json: true },
];

// Extract every media URL stored on a row, including gallery JSON.
export function mediaUrlsFromRow(cfg, row) {
  if (!cfg || !row) return [];
  const urls = [];
  for (const f of cfg.fields || []) {
    if (f.type !== "image" && f.type !== "file" && f.type !== "gallery") continue;
    const value = row[f.name];
    if (!value) continue;
    if (f.type === "gallery") {
      try {
        const arr = JSON.parse(value);
        if (Array.isArray(arr)) {
          for (const item of arr) if (item?.src) urls.push(String(item.src));
        }
      } catch {
        // Ignore malformed gallery JSON; it will not be treated as a file reference.
      }
    } else {
      urls.push(String(value));
    }
  }
  return [...new Set(urls)];
}

// Turn a stored URL back into an R2 object key.
export async function mediaKeyFromUrl(url) {
  const value = String(url || "");
  if (!value) return null;

  const marker = "/api/media/";
  const at = value.indexOf(marker);
  if (at >= 0) {
    try {
      return decodeURIComponent(value.slice(at + marker.length));
    } catch {
      return value.slice(at + marker.length);
    }
  }

  if (value.startsWith("uploads/")) return value;

  try {
    const env = await cfEnv();
    const base = String(env.MEDIA_PUBLIC_URL || "").replace(/\/+$/, "");
    if (base && value.startsWith(`${base}/`)) return value.slice(base.length + 1);
  } catch {
    // No public media base configured.
  }

  return null;
}

async function isReferenced(url) {
  for (const ref of REFS) {
    const row = ref.json
      ? await qFirst(`SELECT 1 AS x FROM ${ref.table} WHERE instr(${ref.column}, ?) > 0 LIMIT 1`, [url])
      : await qFirst(`SELECT 1 AS x FROM ${ref.table} WHERE ${ref.column} = ? LIMIT 1`, [url]);
    if (row) return true;
  }
  return false;
}

// Delete each URL from R2 + the media table if no content row references it.
// Returns a small status list so callers can report what happened.
export async function cleanupMediaUrls(urls) {
  const list = [...new Set((urls || []).filter(Boolean))];
  const status = [];
  if (!list.length) return status;

  for (const url of list) {
    const entry = { url, referenced: false, key: null, deleted: false, error: null };
    try {
      if (await isReferenced(url)) {
        entry.referenced = true;
        status.push(entry);
        continue;
      }

      const key = await mediaKeyFromUrl(url);
      entry.key = key;
      if (key) {
        const bucket = await getMEDIA();
        if (bucket) {
          try {
            await bucket.delete(key);
          } catch (e) {
            entry.error = `r2: ${e?.message || e}`;
            console.warn("[media-cleanup] R2 delete failed:", e?.message || e);
          }
        }
      }

      await qRun(`DELETE FROM media WHERE url = ? OR r2_key = ?`, [url, key || url]);
      entry.deleted = true;
    } catch (e) {
      entry.error = String(e?.message || e);
      console.warn("[media-cleanup] failed:", url, e?.message || e);
    }
    status.push(entry);
  }
  return status;
}
