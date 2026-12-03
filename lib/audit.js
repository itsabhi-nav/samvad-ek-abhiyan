// Append-only admin audit log. Never throws into the request path.
import { getDB } from "./cf.js";

export async function logAudit({ admin, action, entity, entityId, diff }) {
  try {
    const db = await getDB();
    if (!db) {
      console.warn("[audit] DB not configured; skipped", { action, entity, entityId });
      return;
    }
    const safeDiff = diff == null ? null : JSON.stringify(diff).slice(0, 4000);
    await db
      .prepare(
        "INSERT INTO audit_log (id,admin,action,entity,entity_id,diff,created_at) VALUES (?,?,?,?,?,?,datetime('now'))"
      )
      .bind(
        crypto.randomUUID(),
        admin || "unknown",
        action,
        entity,
        entityId == null ? null : String(entityId),
        safeDiff
      )
      .run();
  } catch (e) {
    console.warn("[audit] write failed:", e?.message || e);
  }
}
