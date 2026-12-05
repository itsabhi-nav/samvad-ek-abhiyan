import Link from "next/link";
import { requirePageAdmin } from "@/lib/admin-guard";
import { qFirst } from "@/lib/db";
import { SITE_IMAGES } from "@/lib/site-images";
import { MediaField } from "@/components/admin/AdminFields";
import EditorForm from "@/components/admin/EditorForm";

export const dynamic = "force-dynamic";

function label(path) {
  return path.replace("/images/", "").replace(/\.(png|jpe?g|webp)$/i, "").replaceAll("/", " · ").replaceAll("-", " ");
}
export default async function SiteImages({ searchParams }) {
  const { csrf } = await requirePageAdmin();
  const params = await searchParams;
  let overrides = {}, error = false;
  try {
    const row = await qFirst("SELECT value FROM site_settings WHERE key='siteImageOverrides'");
    overrides = JSON.parse(row?.value || "{}");
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) overrides = {};
  } catch { error = true; }
  return <>
    <div className="admin-head"><div><h1>Website photos</h1><p>Change the existing photos used in the website design.</p></div><Link className="admin-btn" href="/admin/media">Media library</Link></div>
    {params?.saved && <div className="admin-flash" role="status">Saved. Photos will update on the website shortly.</div>}
    {(error || params?.error) && <div className="admin-flash admin-flash--error" role="alert">Could not load or save photos. Please refresh and try again.</div>}
    <div className="admin-note">Some design photos are shared across multiple places. Replacing one here changes every place that uses that original photo. Story, category, initiative and issue photos can also be changed individually in their own editors. Removing a replacement restores the original.</div>
    {!error && <EditorForm action="/api/admin/site-images" method="post" className="admin-form"><input type="hidden" name="_csrf" value={csrf} />
      {SITE_IMAGES.map((path) => <details className="admin-card" key={path}><summary>{label(path)}</summary><p className="admin-muted">Current website photo</p><MediaField name={`image:${path}`} initialValue={overrides[path] || path} csrf={csrf} /></details>)}
      <div className="admin-actions admin-form__actions"><button className="admin-btn admin-btn--primary" type="submit">Save website photos</button></div>
    </EditorForm>}
  </>;
}
