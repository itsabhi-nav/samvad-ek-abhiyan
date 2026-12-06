import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageAdmin } from "@/lib/admin-guard";
import { getEntity } from "@/lib/admin-entities";
import { dbReady, qAll, qFirst } from "@/lib/db";
import { initiativeDocument } from "@/lib/initiative-document";
import EditorForm from "@/components/admin/EditorForm";
import BroadcastButton from "@/components/admin/BroadcastButton";
import {
  DeleteButton,
  FactsField,
  GalleryField,
  MediaField,
  ProfileField,
} from "@/components/admin/AdminFields";
import {
  LimitedBilingual,
  LimitedInput,
  LimitedTextarea,
} from "@/components/admin/LimitedFields";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES = {
  validation: "Please check the required fields and try again.",
  duplicate: "A similar item already exists. Change the title a little and save again.",
  db: "The database could not save this. Please try again.",
  readonly: "This section is read-only.",
  csrf: "Security check failed. Reload the page and try again.",
  notfound: "This item no longer exists.",
  r2: "File storage is not ready, so uploads are disabled.",
  upload: "The file could not be uploaded. Check the type and size.",
};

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

function today() {
  return new Date().toISOString().slice(0, 10);
}

function Field({ field: f, value, options, isNew, row, csrf }) {
  const label = (
    <>
      {f.label || f.name}
      {f.required ? <span className="admin-required">required</span> : null}
    </>
  );

  if (f.type === "image") {
    return (
      <div className="admin-field">
        <span className="admin-field__label">{label}</span>
        <MediaField name={f.name} initialValue={value || ""} csrf={csrf} accept="image/*" />
        <span className="admin-help admin-help--limit">Max 10 MB *</span>
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "file") {
    return (
      <div className="admin-field">
        <span className="admin-field__label">{label}</span>
        <MediaField name={f.name} initialValue={value || ""} csrf={csrf} accept="application/pdf" />
        <span className="admin-help admin-help--limit">Max 25 MB *</span>
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "facts") {
    return (
      <div className="admin-field">
        <span className="admin-field__label">{label}</span>
        <FactsField name={f.name} initialValue={value || ""} />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "gallery") {
    return (
      <div className="admin-field">
        <span className="admin-field__label">{label}</span>
        <GalleryField name={f.name} initialValue={value || ""} csrf={csrf} />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "profile") {
    return (
      <div className="admin-field">
        <span className="admin-field__label">{label}</span>
        <ProfileField name={f.name} initialValue={value || ""} />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "checkbox") {
    return (
      <label className="admin-check">
        <input type="checkbox" name={f.name} defaultChecked={!!value} />
        <span>
          {label}
          {f.help ? <span className="admin-help">{f.help}</span> : null}
        </span>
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
        <select name={f.name} defaultValue={value ?? ""} required={!!f.required}>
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
    const multiline = f.type !== "bilingual-text";
    return (
      <div className="admin-field" data-required-bilingual={f.required ? "true" : undefined}>
        <span className="admin-field__label">{label}</span>
        <LimitedBilingual
          name={f.name}
          values={obj}
          max={f.max || (f.type === "bilingual-text" ? 300 : f.type === "bilingual-paras" ? 100000 : 800)}
          multiline={multiline}
          required={!!f.required}
          placeholderHi={f.type === "bilingual-paras" ? "Leave a blank line between paragraphs" : undefined}
          placeholderEn={f.type === "bilingual-paras" ? "Leave a blank line between paragraphs" : undefined}
        />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </div>
    );
  }

  if (f.type === "textarea") {
    return (
      <label>
        {label}
        <LimitedTextarea name={f.name} defaultValue={value ?? ""} max={f.max || 20000} />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </label>
    );
  }

  if (f.type === "number" || f.type === "date") {
    return (
      <label>
        {label}
        <input
          type={f.type}
          step={f.type === "number" ? "any" : undefined}
          name={f.name}
          defaultValue={value ?? ""}
          required={!!f.required}
        />
        {f.help ? <span className="admin-help">{f.help}</span> : null}
      </label>
    );
  }

  return (
    <label>
      {label}
      <LimitedInput name={f.name} defaultValue={value ?? ""} max={f.max || 2000} required={!!f.required} />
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
  if (!cfg || cfg.hidden || cfg.readOnly) notFound();

  const isNew = id === "new";
  const ready = await dbReady();
  let row = null;
  let loadError = null;

  if (!isNew) {
    if (!ready) {
      loadError = "The database is not connected, so this item cannot be opened.";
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
    if (f.type === "hidden") continue;
    if (f.type.startsWith("bilingual")) {
      values[f.name] = isNew ? { hi: "", en: "" } : bilingual(row?.[f.name]);
    } else if (entity === "initiatives" && f.name === "document") {
      values[f.name] = isNew ? "" : initiativeDocument(row?.document)?.href || "";
    } else if (f.type === "checkbox") {
      values[f.name] = isNew ? !!f.default : !!row?.[f.name];
    } else if (f.type === "facts" || f.type === "gallery" || f.type === "profile") {
      values[f.name] = isNew ? "" : row?.[f.name] ?? "";
    } else if (f.auto === "today") {
      values[f.name] = isNew ? today() : row?.[f.name] ?? "";
    } else {
      values[f.name] = isNew ? f.default ?? "" : row?.[f.name] ?? "";
    }
  }

  // Issues: derive the quarter from the existing id (YYYY-qN).
  if (entity === "issues") {
    const m = /^(\d{4})-q([1-4])$/i.exec(String(id || ""));
    values._quarter = m ? m[2] : "1";
    if (isNew) values.year = new Date().getFullYear();
  }
  if (isNew && entity === "initiatives" && !values.year) {
    values.year = new Date().getFullYear();
  }

  // Build friendly sections, skipping internal fields.
  const sections = [];
  for (const f of cfg.fields || []) {
    if (f.type === "hidden") continue;
    const name = f.section || "Details";
    let section = sections.find((s) => s.name === name);
    if (!section) {
      section = { name, fields: [] };
      sections.push(section);
    }
    section.fields.push(f);
  }

  const error = typeof sp?.error === "string" ? ERROR_MESSAGES[sp.error] || "Request failed." : null;
  const singular = cfg.label.replace(/ies$/i, "y").replace(/s$/i, "").toLowerCase();
  const title = isNew ? `New ${singular}` : `Edit ${singular}`;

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
          The database is not connected. Enable the <code>DB</code> binding before saving.
        </div>
      ) : null}
      {loadError ? <div className="admin-flash admin-flash--error">{loadError}</div> : null}
      {sp?.broadcast === "queued" ? <div className="admin-flash" role="status">Newsletter queued for subscribers. Check the dashboard for its progress.</div> : null}
      {sp?.broadcast === "unavailable" ? <div className="admin-flash admin-flash--error">Publish this item and enable newsletters before sending it.</div> : null}
      {sp?.broadcast === "error" ? <div className="admin-flash admin-flash--error">Could not queue this newsletter. Please try again.</div> : null}

      {!isNew && row?.status === "published" && ["stories", "initiatives", "issues", "pathshaala_videos"].includes(entity) ? (
        <div className="admin-card">
          <h2>Newsletter</h2>
          <p className="admin-muted">Send the currently saved version of this item again to newsletter subscribers.</p>
          <form action="/api/admin/newsletter-broadcast" method="post">
            <input type="hidden" name="_csrf" value={csrf} />
            <input type="hidden" name="entity" value={entity} />
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="request_id" value={crypto.randomUUID()} />
            <BroadcastButton />
          </form>
        </div>
      ) : null}

      <div className="admin-card">
        <EditorForm action={`/api/admin/save/${entity}`} method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <input type="hidden" name="_id" value={isNew ? "" : id} />

          <div className="admin-note admin-note--soft">
            Complete fields marked <span className="admin-required">required</span>. For Hindi/English
            fields, one language is enough. File size limits appear beside each upload.
          </div>

          {sections.map((section) => (
            <div className="admin-section" key={section.name}>
              <h3>{section.name}</h3>
              {section.fields.map((f) => (
                <Field
                  key={f.name}
                  field={f}
                  value={values[f.name]}
                  options={optionSets[f.name]}
                  isNew={isNew}
                  row={row}
                  csrf={csrf}
                />
              ))}
            </div>
          ))}

          <div className="admin-actions admin-form__actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              {isNew ? "Create" : "Save changes"}
            </button>
            <Link className="admin-btn" href={`/admin/${entity}`}>
              Cancel
            </Link>
          </div>
        </EditorForm>

        {!isNew ? (
          <form
            action={`/api/admin/delete/${entity}`}
            method="post"
            className="admin-actions admin-delete"
          >
            <input type="hidden" name="_csrf" value={csrf} />
            <input type="hidden" name="_id" value={id} />
            <DeleteButton>Delete this {singular}</DeleteButton>
            <span className="admin-muted">This cannot be undone. Uploaded photos for this item are removed too.</span>
          </form>
        ) : null}
      </div>
    </>
  );
}
