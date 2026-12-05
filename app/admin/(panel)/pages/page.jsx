import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { dbReady, qAll } from "@/lib/db";
import TreeEditor from "@/components/admin/TreeEditor";
import EditorForm from "@/components/admin/EditorForm";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES = {
  validation: "Some text was too long or in the wrong format. Please check and save again.",
  db: "The database could not save this. Please try again.",
  csrf: "Security check failed. Reload the page and try again.",
};

const CONTENT_KEYS = ["content.hi", "content.en"];
const MAGAZINE_KEYS = ["archiveYears", "issueMeta", "issuePreviews"];

function readValues(rows) {
  const out = {};
  for (const row of rows || []) out[row.key] = row.value || "";
  return out;
}

export default async function WebsiteText({ searchParams }) {
  const sp = await searchParams;
  const { csrf } = await requirePageAdmin();

  const ready = await dbReady();
  let values = {};
  let loadError = null;

  if (ready) {
    try {
      const rows = await qAll(
        "SELECT key, value FROM site_settings WHERE key IN (?, ?, ?, ?, ?)",
        [...CONTENT_KEYS, ...MAGAZINE_KEYS]
      );
      values = readValues(rows);
    } catch (e) {
      loadError = e?.message || "Database query failed";
    }
  }

  const saved = sp?.saved === "1";
  const error = typeof sp?.error === "string" ? ERROR_MESSAGES[sp.error] || "Request failed." : null;

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Website text</h1>
          <p>
            Headings, buttons, form labels and small messages shown across the public website.
            Open a section to edit it.
          </p>
        </div>
        <div className="admin-actions">
          <Link className="admin-btn" href="/admin">
            ← Dashboard
          </Link>
        </div>
      </div>

      {saved ? <div className="admin-flash">Saved. The public site will show the new text.</div> : null}
      {error ? <div className="admin-flash admin-flash--error">{error}</div> : null}
      {!ready ? (
        <div className="admin-flash admin-flash--error">The database is not connected.</div>
      ) : null}
      {loadError ? <div className="admin-flash admin-flash--error">{loadError}</div> : null}

      <div className="admin-note admin-note--soft">
        Edit only the words you want to change. Each box shows a live counter (used / maximum).
        Empty boxes are allowed. Do not remove a whole section unless you are sure.
      </div>

      <div className="admin-card">
        <EditorForm action="/api/admin/pages" method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <div className="admin-section">
            <h3>Website text — Hindi</h3>
              <TreeEditor
                name="content.hi"
                initialValue={values["content.hi"] || "{}"}
                rootLabel="Hindi text"
                omit={["issues", "lang"]}
                csrf={csrf}
              />
          </div>
          <div className="admin-actions admin-form__actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              Save Hindi text
            </button>
          </div>
        </EditorForm>
      </div>

      <div className="admin-card">
        <EditorForm action="/api/admin/pages" method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <div className="admin-section">
            <h3>Website text — English</h3>
              <TreeEditor
                name="content.en"
                initialValue={values["content.en"] || "{}"}
                rootLabel="English text"
                omit={["issues", "lang"]}
                csrf={csrf}
              />
          </div>
          <div className="admin-actions admin-form__actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              Save English text
            </button>
          </div>
        </EditorForm>
      </div>

      <div className="admin-card">
        <h2>Magazine archive</h2>
        <p className="admin-muted">
          Extra years shown in the magazine archive and the page numbers used by the inside-page
          previews. New issues are added automatically from their issue ID, so you normally do not
          need to change anything here.
        </p>
        <EditorForm action="/api/admin/pages" method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <div className="admin-section">
            <h3>Archive years</h3>
            <TreeEditor
              name="archiveYears"
              initialValue={values.archiveYears || "[]"}
              rootLabel="Years"
            />
          </div>
          <div className="admin-section">
            <h3>Inside-page previews</h3>
            <TreeEditor
              name="issuePreviews"
              initialValue={values.issuePreviews || "{}"}
              rootLabel="Issues"
            />
          </div>
          <div className="admin-section">
            <h3>Older issue quarters</h3>
            <TreeEditor
              name="issueMeta"
              initialValue={values.issueMeta || "{}"}
              rootLabel="Older issues"
            />
          </div>
          <div className="admin-actions admin-form__actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              Save magazine archive
            </button>
          </div>
        </EditorForm>
      </div>
    </>
  );
}
