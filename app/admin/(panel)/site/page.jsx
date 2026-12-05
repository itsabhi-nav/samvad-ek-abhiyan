import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { dbReady, qFirst } from "@/lib/db";
import { LimitedInput, LimitedTextarea } from "@/components/admin/LimitedFields";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES = {
  validation: "Please check the phone number, email and links.",
  db: "The database could not save these details. Please try again.",
  csrf: "Security check failed. Reload the page and try again.",
  notfound: "Site details were not found. Apply the database seed first.",
};

function readSite(value) {
  try {
    return JSON.parse(value || "{}") || {};
  } catch {
    return {};
  }
}

function lines(value) {
  return Array.isArray(value) ? value.join("\n") : "";
}

export default async function SiteDetails({ searchParams }) {
  const sp = await searchParams;
  const { csrf } = await requirePageAdmin();

  const ready = await dbReady();
  let site = {};
  let loadError = null;

  if (ready) {
    try {
      const row = await qFirst("SELECT value FROM site_settings WHERE key = 'site'");
      if (row?.value) site = readSite(row.value);
      else loadError = ERROR_MESSAGES.notfound;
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
          <h1>Site details</h1>
          <p>Phone, email, address and social links used across the whole website.</p>
        </div>
        <div className="admin-actions">
          <Link className="admin-btn" href="/admin">
            ← Dashboard
          </Link>
        </div>
      </div>

      {saved ? <div className="admin-flash">Saved.</div> : null}
      {error ? <div className="admin-flash admin-flash--error">{error}</div> : null}
      {!ready ? (
        <div className="admin-flash admin-flash--error">The database is not connected.</div>
      ) : null}
      {loadError ? <div className="admin-flash admin-flash--error">{loadError}</div> : null}

      <div className="admin-card">
        <form action="/api/admin/site" method="post" className="admin-form">
          <input type="hidden" name="_csrf" value={csrf} />
          <div className="admin-note admin-note--soft">
            Each box shows a live counter (used / maximum). A number followed by <b>*</b> is the
            maximum allowed.
          </div>

          <div className="admin-section">
            <h3>Contact</h3>
            <label>
              Website address
              <LimitedInput name="url" defaultValue={site.url || ""} max={500} placeholder="https://samvadabhiyaan.com" />
            </label>
            <div className="admin-row">
              <label>
                Email
                <LimitedInput name="email" type="email" defaultValue={site.email || ""} max={200} />
              </label>
              <label>
                Phone (shown on the site)
                <LimitedInput name="phone" defaultValue={site.phone || ""} max={50} placeholder="+91 90393 07891" />
              </label>
            </div>
            <div className="admin-row">
              <label>
                Contact person (Hindi)
                <LimitedInput name="contactPerson.hi" defaultValue={site.contactPerson?.hi || ""} max={200} />
              </label>
              <label>
                Contact person (English)
                <LimitedInput name="contactPerson.en" defaultValue={site.contactPerson?.en || ""} max={200} />
              </label>
            </div>
          </div>

          <div className="admin-section">
            <h3>Address</h3>
            <div className="admin-row">
              <label>
                Address (Hindi) — one line per row
                <LimitedTextarea name="address.hi" defaultValue={lines(site.address?.hi)} max={1000} />
              </label>
              <label>
                Address (English) — one line per row
                <LimitedTextarea name="address.en" defaultValue={lines(site.address?.en)} max={1000} />
              </label>
            </div>
          </div>

          <div className="admin-section">
            <h3>Social links</h3>
            <label>
              X / Twitter
              <LimitedInput name="social.twitter" defaultValue={site.social?.twitter || ""} max={500} placeholder="https://x.com/…" />
            </label>
            <label>
              Instagram
              <LimitedInput name="social.instagram" defaultValue={site.social?.instagram || ""} max={500} placeholder="https://instagram.com/…" />
            </label>
            <label>
              Facebook
              <LimitedInput name="social.facebook" defaultValue={site.social?.facebook || ""} max={500} placeholder="https://facebook.com/…" />
            </label>
          </div>

          <div className="admin-section">
            <h3>Registration</h3>
            <label>
              RNI number
              <LimitedInput name="rni" defaultValue={site.rni || ""} max={100} />
            </label>
          </div>

          <div className="admin-actions admin-form__actions">
            <button className="admin-btn admin-btn--primary" type="submit" disabled={!ready}>
              Save details
            </button>
            <Link className="admin-btn" href="/admin">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </>
  );
}
