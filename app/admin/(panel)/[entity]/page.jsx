import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import {
  DELETE_BLOCKED,
  displayCell,
  fieldByName,
  formatBytes,
  getEntity,
  statusText,
} from "@/lib/admin-entities";
import { dbReady, qAll, qFirst } from "@/lib/db";
import { DeleteButton } from "@/components/admin/AdminFields";
import MediaUploadForm from "@/components/admin/MediaUploadForm";
import BroadcastButton from "@/components/admin/BroadcastButton";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES = {
  inuse: "This file is still used on the website. Remove it from the content before deleting it.",
  validation: "Please check the required fields and try again.",
  duplicate: "A similar item already exists. Change the title a little and save again.",
  db: "The database could not complete this. Please try again.",
  readonly: "This section is read-only.",
  csrf: "Security check failed. Reload the page and try again.",
  notfound: "This item no longer exists.",
  order: "Could not update the order. Please refresh and try again.",
  r2: "File storage is not ready, so uploads are disabled.",
  upload: "The file could not be uploaded. Check the type and size.",
};

function labelFor(cfg, column) {
  return fieldByName(cfg, column)?.label || column.replace(/_/g, " ");
}

function safeHref(value) {
  const s = String(value || "");
  if (s.startsWith("/") || s.startsWith("https://") || s.startsWith("http://")) return s;
  return "#";
}

function formatWhen(value) {
  if (!value) return "—";
  const d = new Date(String(value).replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Cell({ cfg, row, column }) {
  if (["image", "photo", "cover"].includes(column)) {
    if (!row[column]) return <span className="admin-muted">—</span>;
    return <img className="admin-thumb" src={safeHref(row[column])} alt="" loading="lazy" />;
  }
  if (column === "filename") {
    return (
      <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
        {row.kind === "image" && row.url ? <img className="admin-thumb" src={safeHref(row.url)} alt="" /> : null}
        <span>{row.filename || "—"}</span>
      </span>
    );
  }
  if (column === "kind") {
    return row.kind === "pdf" ? "PDF" : row.kind === "image" ? "Photo" : row.kind || "—";
  }
  if (column === "bytes") {
    return formatBytes(row.bytes);
  }
  if (column === "status") {
    const value = row.status || "draft";
    return <span className={`admin-badge admin-badge--${value === "published" ? "ok" : "draft"}`}>{statusText(value)}</span>;
  }
  if (column === "read") {
    return (
      <span className={`admin-badge ${row.read ? "admin-badge--ok" : "admin-badge--warn"}`}>
        {row.read ? "Read" : "Unread"}
      </span>
    );
  }
  if (column === "created_at") {
    return formatWhen(row.created_at);
  }
  if (column === "action") {
    return <span className="admin-badge">{row.action || "—"}</span>;
  }
  if (column === "message") {
    const text = String(row.message || "");
    return <span title={text}>{text.length > 90 ? `${text.slice(0, 90)}…` : text || "—"}</span>;
  }
  if (column === "email") {
    const value = String(row.email || "");
    return value ? <a href={`mailto:${value}`}>{value}</a> : <span className="admin-muted">—</span>;
  }
  if (column === "phone") {
    const value = String(row.phone || "");
    return value ? <a href={`tel:${value.replace(/[^\d+]/g, "")}`}>{value}</a> : <span className="admin-muted">—</span>;
  }
  if (column === "type") {
    const value = String(row.type || "");
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : "—";
  }
  return displayCell(cfg, row, column);
}

export default async function EntityList({ params, searchParams }) {
  const { entity } = await params;
  const sp = await searchParams;
  const { csrf } = await requirePageAdmin();

  if (entity === "login") notFound();
  const cfg = getEntity(entity);
  if (!cfg || cfg.hidden) notFound();

  const q = typeof sp?.q === "string" ? sp.q.trim() : "";
  const status = typeof sp?.status === "string" ? sp.status : "";
  const page = Math.max(1, Number(sp?.page) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;

  const ready = await dbReady();
  let rows = [];
  let total = 0;
  let dbError = null;

  const where = [];
  const bindings = [];
  if (q && cfg.search?.length) {
    where.push(`(${cfg.search.map((c) => `${c} LIKE ?`).join(" OR ")})`);
    for (const _ of cfg.search) bindings.push(`%${q}%`);
  }
  const hasStatus = (cfg.fields || []).some((f) => f.name === "status");
  if (status && hasStatus) {
    where.push("status = ?");
    bindings.push(status);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  if (ready) {
    try {
      rows = await qAll(
        `SELECT * FROM ${cfg.table} ${whereSql} ORDER BY ${cfg.order} LIMIT ? OFFSET ?`,
        [...bindings, limit, offset]
      );
      const countRow = await qFirst(`SELECT COUNT(*) AS n FROM ${cfg.table} ${whereSql}`, bindings);
      total = Number(countRow?.n || 0);
    } catch (e) {
      dbError = e?.message || "Database query failed";
    }
  }

  const flash = sp?.ordered ? "Order saved. The website will update shortly." : sp?.broadcast === "queued" ? "Newsletter queued. Check Newsletter history for progress." : sp?.saved
    ? "Saved."
    : sp?.deleted
      ? "Deleted."
      : sp?.read
        ? "Marked as read."
        : null;
  const error = typeof sp?.error === "string" ? ERROR_MESSAGES[sp.error] || "Request failed." : null;
  const broadcastError = sp?.broadcast === "unavailable" ? "Publish this item and enable newsletters before sending." : sp?.broadcast === "error" ? "Could not queue this newsletter. Please try again." : null;

  const canEdit = !cfg.readOnly;
  const canDelete = !DELETE_BLOCKED.has(entity);
  const hasActions = canEdit || canDelete || entity === "enquiries";
  const exportType = ["subscribers", "enquiries", "audit"].includes(entity) ? entity : null;
  const statusOptions = fieldByName(cfg, "status")?.options || [];
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const singular = cfg.label.replace(/ies$/i, "y").replace(/s$/i, "").toLowerCase();

  function hrefWith(overrides = {}) {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    for (const [k, v] of Object.entries(overrides)) {
      if (v != null && v !== "") p.set(k, String(v));
    }
    const s = p.toString();
    return `/admin/${entity}${s ? `?${s}` : ""}`;
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{cfg.label}</h1>
          <p>
            {total} item{total === 1 ? "" : "s"}
            {cfg.readOnly ? " · read-only" : ""}
          </p>
        </div>
        <div className="admin-actions">
          {entity === "stories" && <Link className="admin-btn" href="/admin/home-stories">Choose homepage stories</Link>}
          {entity === "story_categories" && <Link className="admin-btn" href="/admin/home-topics">Choose homepage topics</Link>}
          {canEdit ? (
            <Link className="admin-btn admin-btn--primary" href={`/admin/${entity}/new`}>
              + New {singular}
            </Link>
          ) : null}
          {exportType ? (
            <a className="admin-btn" href={`/api/admin/export/${exportType}`}>
              Export CSV
            </a>
          ) : null}
        </div>
      </div>

      {flash ? <div className="admin-flash">{flash}</div> : null}
      {error ? <div className="admin-flash admin-flash--error">{error}</div> : null}
      {broadcastError ? <div className="admin-flash admin-flash--error">{broadcastError}</div> : null}
      {!ready ? (
        <div className="admin-flash admin-flash--error">
          The database is not connected. Apply the schema and enable the <code>DB</code> binding.
        </div>
      ) : null}
      {dbError ? (
        <div className="admin-flash admin-flash--error">Database error: {dbError}</div>
      ) : null}

      {entity === "media" ? (
        <div className="admin-card">
          <h2>Upload a photo or PDF</h2>
          <p className="admin-muted">
            Photo: <b>Max 10 MB *</b> · PDF: <b>Max 25 MB *</b>. You can also upload directly
            inside a story, person or initiative form. Photos are optimized for the web when possible.
          </p>
          <MediaUploadForm csrf={csrf} />
        </div>
      ) : null}

      <div className="admin-card">
        {entity === "people" ? <p className="admin-note">Use the arrows beside each person to set their order on the About page. Only published people appear on the website. Clear search and filters to change the order.</p> : null}
        <form className="admin-search" method="get" action={`/admin/${entity}`}>
          <input type="search" name="q" defaultValue={q} placeholder={`Search ${cfg.label.toLowerCase()}…`} aria-label={`Search ${cfg.label.toLowerCase()}`} />
          {hasStatus ? (
            <select name="status" defaultValue={status} aria-label="Filter by status">
              <option value="">All statuses</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {statusText(s)}
                </option>
              ))}
            </select>
          ) : null}
          <button className="admin-btn" type="submit">
            Search
          </button>
          {q || status ? (
            <Link className="admin-btn" href={`/admin/${entity}`}>
              Clear
            </Link>
          ) : null}
        </form>

        {rows.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table admin-table--cards">
              <thead>
                <tr>
                  {cfg.list.map((col) => (
                    <th key={col}>{labelFor(cfg, col)}</th>
                  ))}
                  {hasActions ? <th>Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = row[cfg.pk];
                  return (
                    <tr key={String(id)}>
                      {cfg.list.map((col) => (
                        <td key={col} data-label={labelFor(cfg, col)}>
                          <Cell cfg={cfg} row={row} column={col} />
                        </td>
                      ))}
                      {hasActions ? <td className="actions" data-label="Actions">
                        <div className="admin-actions">
                          {canEdit ? (
                            <Link className="admin-btn" href={`/admin/${entity}/${encodeURIComponent(id)}`}>
                              Edit
                            </Link>
                          ) : null}
                          {entity === "people" && !q && !status ? (
                            <form action="/api/admin/people-order" method="post" className="people-order-actions">
                              <input type="hidden" name="_csrf" value={csrf} />
                              <input type="hidden" name="id" value={id} />
                              <input type="hidden" name="page" value={page} />
                              <button className="admin-btn" type="submit" name="direction" value="up" disabled={offset + rows.indexOf(row) === 0} aria-label={`Move ${displayCell(cfg, row, "name")} up`}>↑ <span>Up</span></button>
                              <button className="admin-btn" type="submit" name="direction" value="down" disabled={offset + rows.indexOf(row) >= total - 1} aria-label={`Move ${displayCell(cfg, row, "name")} down`}>↓ <span>Down</span></button>
                            </form>
                          ) : null}
                          {row.status === "published" && ["stories", "initiatives", "issues", "pathshaala_videos"].includes(entity) ? (
                            <BroadcastButton csrf={csrf} entity={entity} id={id} requestId={crypto.randomUUID()} />
                          ) : null}
                          {entity === "enquiries" && !row.read ? (
                            <form action="/api/admin/mark-read" method="post">
                              <input type="hidden" name="_csrf" value={csrf} />
                              <input type="hidden" name="_id" value={id} />
                              <button className="admin-btn" type="submit">
                                Mark read
                              </button>
                            </form>
                          ) : null}
                          {canDelete ? (
                            <form action={`/api/admin/delete/${entity}`} method="post">
                              <input type="hidden" name="_csrf" value={csrf} />
                              <input type="hidden" name="_id" value={id} />
                              <DeleteButton className="admin-btn admin-btn--danger">Delete</DeleteButton>
                            </form>
                          ) : null}
                        </div>
                      </td> : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">
            {ready ? (q || status ? "No results found. Try a different search." : canEdit ? "Nothing here yet. Use the button above to add the first item." : "Nothing here yet.") : "Connect the database to load items."}
          </p>
        )}

        {totalPages > 1 ? (
          <div className="admin-pager">
            {page > 1 ? (
              <Link className="admin-btn" href={hrefWith({ page: page - 1 })}>
                ← Previous
              </Link>
            ) : null}
            <span>
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link className="admin-btn" href={hrefWith({ page: page + 1 })}>
                Next →
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
