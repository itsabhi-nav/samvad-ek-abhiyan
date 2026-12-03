import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import { displayCell, fieldByName, getEntity } from "@/lib/admin-entities";
import { dbReady, qAll, qFirst } from "@/lib/db";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES = {
  validation: "Save failed. Check required fields, slug, numbers and JSON.",
  duplicate: "That slug or ID already exists.",
  db: "Database error. Check the D1 binding and schema.",
  readonly: "This entity is read-only.",
  csrf: "Security check failed. Reload the page and try again.",
  notfound: "Record not found.",
  r2: "R2 is not configured, so uploads are disabled.",
  upload: "Upload failed. Check file type and size.",
};

function labelFor(cfg, column) {
  return fieldByName(cfg, column)?.label || column.replace(/_/g, " ");
}

function safeHref(value) {
  const s = String(value || "");
  if (s.startsWith("/") || s.startsWith("https://") || s.startsWith("http://")) return s;
  return "#";
}

function Cell({ cfg, row, column }) {
  if (column === "url" && row.url) {
    return (
      <a href={safeHref(row.url)} target="_blank" rel="noopener noreferrer">
        {String(row.url).slice(0, 48)}
      </a>
    );
  }
  if (column === "filename" && row.kind === "image" && row.url) {
    return (
      <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <img className="admin-thumb" src={safeHref(row.url)} alt="" />
        <span>{row.filename || "—"}</span>
      </span>
    );
  }
  if (column === "status") {
    return <span className={`admin-badge admin-badge--${row.status === "published" ? "ok" : "draft"}`}>{row.status || "—"}</span>;
  }
  if (column === "read") {
    return (
      <span className={`admin-badge ${row.read ? "admin-badge--ok" : "admin-badge--warn"}`}>
        {row.read ? "Read" : "Unread"}
      </span>
    );
  }
  if (column === "diff") {
    const text = row.diff ? String(row.diff) : "—";
    return <span title={text}>{text.length > 70 ? `${text.slice(0, 70)}…` : text}</span>;
  }
  return displayCell(cfg, row, column);
}

export default async function EntityList({ params, searchParams }) {
  const { entity } = await params;
  const sp = await searchParams;
  const { csrf } = await requirePageAdmin();

  if (entity === "login") notFound();
  const cfg = getEntity(entity);
  if (!cfg) notFound();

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

  const flash = sp?.saved
    ? "Saved."
    : sp?.deleted
      ? "Deleted."
      : sp?.read
        ? "Marked read."
        : null;
  const error = typeof sp?.error === "string" ? ERROR_MESSAGES[sp.error] || "Request failed." : null;

  const canEdit = !cfg.readOnly;
  const canDelete = ["media", "subscribers", "enquiries"].includes(entity);
  const exportType = ["subscribers", "enquiries", "audit"].includes(entity) ? entity : null;
  const statusOptions = fieldByName(cfg, "status")?.options || [];
  const totalPages = Math.max(1, Math.ceil(total / limit));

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
            {total} record{total === 1 ? "" : "s"}
            {cfg.readOnly ? " · read-only" : ""}
          </p>
        </div>
        <div className="admin-actions">
          {canEdit ? (
            <Link className="admin-btn admin-btn--primary" href={`/admin/${entity}/new`}>
              {entity === "settings" ? "New key" : `New ${cfg.label.replace(/s$/, "").toLowerCase()}`}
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
      {!ready ? (
        <div className="admin-flash admin-flash--error">
          D1 is not configured. Apply the schema and enable the <code>DB</code> binding to use the admin.
        </div>
      ) : null}
      {dbError ? (
        <div className="admin-flash admin-flash--error">Database error: {dbError}</div>
      ) : null}

      {entity === "media" ? (
        <div className="admin-card">
          <h2>Upload</h2>
          <p className="admin-muted">
            Images up to 10 MB, PDFs up to 25 MB. Files are stored in R2 and served through{" "}
            <code>/api/media/…</code> (or <code>MEDIA_PUBLIC_URL</code> if configured).
          </p>
          <form
            action="/api/admin/upload"
            method="post"
            encType="multipart/form-data"
            className="admin-actions"
          >
            <input type="hidden" name="_csrf" value={csrf} />
            <input type="file" name="file" required />
            <input className="admin-search" name="title" placeholder="Optional title" />
            <button className="admin-btn admin-btn--primary" type="submit">
              Upload
            </button>
          </form>
        </div>
      ) : null}

      <div className="admin-card">
        <form className="admin-search" method="get" action={`/admin/${entity}`}>
          <input name="q" defaultValue={q} placeholder="Search…" />
          {hasStatus ? (
            <select name="status" defaultValue={status}>
              <option value="">All statuses</option>
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : null}
          <button className="admin-btn" type="submit">
            Filter
          </button>
          {q || status ? (
            <Link className="admin-btn" href={`/admin/${entity}`}>
              Reset
            </Link>
          ) : null}
        </form>

        {rows.length ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {cfg.list.map((col) => (
                    <th key={col}>{labelFor(cfg, col)}</th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const id = row[cfg.pk];
                  return (
                    <tr key={String(id)}>
                      {cfg.list.map((col) => (
                        <td key={col}>
                          <Cell cfg={cfg} row={row} column={col} />
                        </td>
                      ))}
                      <td className="actions">
                        <div className="admin-actions">
                          {canEdit ? (
                            <Link className="admin-btn" href={`/admin/${entity}/${encodeURIComponent(id)}`}>
                              Edit
                            </Link>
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
                              <button className="admin-btn admin-btn--danger" type="submit">
                                Delete
                              </button>
                            </form>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">
            {ready ? "No records yet." : "Connect D1 to load records."}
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
