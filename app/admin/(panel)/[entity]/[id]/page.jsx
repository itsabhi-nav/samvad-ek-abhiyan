import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import { getEntity } from "@/lib/admin-entities";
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

function prettyJson(value) {
  if (value == null || value === "") return "";
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return String(value);
  }
}

function bilingual(value) {
  if (!value) return { hi: "", en: "" };
  try {
    const o = JSON.parse(value);
    return { hi: o?.hi ?? "", en: o?.en ?? "" };
  } catch {
    return { hi: "", en: "" };
  }
}

function optionLabel(raw, fallback) {
  try {
    const o = JSON.parse(raw);
    return o?.en || o?.hi || fallback;
  } catch {
    return fallback;
  }
}

function Field({ field: f, value, options, isNew, row }) {
  const label = (
    <>
      {f.label || f.name}
      {f.required ? " *" : ""}
    </>
  );

  if (f.createOnly && !isNew) {
    return (
      <label>
        {label}
        <input className="admin-readonly" value={row?.[f.name] ?? ""} readOnly disabled />
        <span className="admin-help">ID cannot be changed after creation.</span>
      </label>
    );
  }

  if (f.type === "checkbox") {
    return (
      <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
        <input type="checkbox" name={f.name} defaultChecked={!!value} />
        {label}
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </label>
    );
  }

  if (f.type === "select") {
    const list = f.options || options || [];
    const values = list.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
    if (value && !values.some((o) => o.value === value)) {
      values.unshift({ value, label: `${value} (current)` });
    }
    return (
      <label>
        {label}
        <select name={f.name} defaultValue={value ?? ""}>
          <option value="">—</option>
          {values.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </label>
    );
  }

  if (f.type === "bilingual-text" || f.type === "bilingual-textarea" || f.type === "bilingual-paras") {
    const obj = typeof value === "object" && value ? value : { hi: "", en: "" };
    const isTextarea = f.type !== "bilingual-text";
    return (
      <div style={{ display: "grid", gap: 6 }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>{label}</span>
        <div className="admin-row">
          <label>
            Hindi
            {isTextarea ? (
              <textarea name={`${f.name}.hi`} defaultValue={obj.hi ?? ""} />
            ) : (
              <input name={`${f.name}.hi`} defaultValue={obj.hi ?? ""} />
            )}
          </label>
          <label>
            English
            {isTextarea ? (
              <textarea name={`${f.name}.en`} defaultValue={obj.en ?? ""} />
            ) : (
              <input name={`${f.name}.en`} defaultValue={obj.en ?? ""} />
            )}
          </label>
        </div>
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "textarea" || f.type === "json") {
    return (
      <label>
        {label}
        <textarea
          className={f.type === "json" ? "admin-json" : undefined}
          name={f.name}
          defaultValue={f.type === "json" ? prettyJson(value) : value ?? ""}
        />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </label>
    );
  }

  return (
    <label>
      {label}
      <input
        type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
        step={f.type === "number" ? "any" : undefined}
        name={f.name}
        defaultValue={value ?? ""}
      />
      {f.help ? <span className="admin-help">{f.help}</span> : null}
    </label>
  );
}

export default async function EntityForm({ params, searchParams }) {
  const { entity, id } = await params;
  const sp = await searchParams;
  const { csrf } = await requirePageAdmin();

  if (entity === "login") notFound();
  const cfg = getEntity(entity);
  if (!cfg || cfg.readOnly) notFound();

  const isNew = id === "new";
  const ready = await dbReady();
  let row = null;
  let loadError = null;

  if (!isNew) {
    if (!ready) {
      loadError = "D1 is not configured, so this record cannot be loaded.";
    } else {
      try {
        row = await qFirst(`SELECT * FROM ${cfg.table} WHERE ${cfg.pk} = ?`, [id]);
        if (!row) notFound();
      } catch (e) {
        loadError = e?.message || "Database query failed";
      }
    }
  }

  const optionSets = {};
  if (ready) {
    for (const f of cfg.fields || []) {
      if (!f.optionsFrom) continue;
      try {
        const opts = await qAll(`SELECT id, name FROM ${f.optionsFrom} ORDER BY ord ASC`);
        optionSets[f.name] = opts.map((o) => ({
          value: o.id,
          label: optionLabel(o.name, o.id),
        }));
      } catch {
        optionSets[f.name] = [];
      }
    }
  }

  const values = {};
  for (const f of cfg.fields || []) {
    if (f.type.startsWith("bilingual")) {
      values[f.name] = isNew ? { hi: "", en: "" } : bilingual(row?.[f.name]);
    } else if (f.type === "checkbox") {
      values[f.name] = isNew ? !!f.default : !!row?.[f.name];
    } else if (f.type === "json") {
      values[f.name] = isNew ? f.default ?? "" : row?.[f.name] ?? "";
    } else {
      values[f.name] = isNew ? f.default ?? "" : row?.[f.name] ?? "";
    }
  }

  const error = typeof sp?.error === "string" ? ERROR_MESSAGES[sp.error] || "Request failed." : null;
  const title = isNew ? `New ${cfg.label.replace(/s$/, "").toLowerCase()}` : `Edit ${cfg.label.replace(/s$/, "").toLowerCase()}`;

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{title}</h1>
          <p>
            <Link href={`/admin/${entity}`}>← Back to {cfg.label}</Link>
          </p>
        </div>
        <div className="admin-actions">
          <Link className="admin-btn" href={`/admin/${entity}`}>
            Cancel
          </Link>
        </div>
      </div>

      {error ? <div className="admin-flash admin-flash--error">{error}</div> : null}
      {!ready ? (
        <div className="admin-flash admin-flash--error">
          D1 is not configured. Enable the <code>DB</code> binding before saving.
        </div>
      ) : null}
      {loadError ? <div className="admin-flash admin-flash--error">{loadError}</div> : null}

      <div className="admin-card">
        <form action={`/api/admin/save/${entity}`} method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <input type="hidden" name="_id" value={isNew ? "" : id} />

          {(cfg.fields || []).map((f) => (
            <Field
              key={f.name}
              field={f}
              value={values[f.name]}
              options={optionSets[f.name]}
              isNew={isNew}
              row={row}
            />
          ))}

          <div className="admin-actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              {isNew ? "Create" : "Save changes"}
            </button>
            <Link className="admin-btn" href={`/admin/${entity}`}>
              Cancel
            </Link>
          </div>
        </form>

        {!isNew ? (
          <form
            action={`/api/admin/delete/${entity}`}
            method="post"
            className="admin-actions"
            style={{ marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)" }}
          >
            <input type="hidden" name="_csrf" value={csrf} />
            <input type="hidden" name="_id" value={id} />
            <button className="admin-btn admin-btn--danger" type="submit" disabled={!ready}>
              Delete
            </button>
            <span className="admin-muted">This cannot be undone.</span>
          </form>
        ) : null}
      </div>
    </>
  );
}
