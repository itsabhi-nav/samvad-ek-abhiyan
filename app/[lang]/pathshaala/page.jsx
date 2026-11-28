import { getContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { pathshaalaCategories, pathshaalaVideos } from "@/lib/pathshaala";
import Words from "@/components/Words";
import Reveal from "@/components/Reveal";
import PathShaalaBrowser from "@/components/PathShaalaBrowser";
import CtaBand from "@/components/CtaBand";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = getContent(lang);
  return pageMetadata({
    lang,
    title: t.pathshaalaPage.metaTitle,
    description: t.pathshaalaPage.metaDesc,
    path: "/pathshaala",
    image: "/images/stock/gram-sabha.jpg",
  });
}

export default async function PathShaala({ params }) {
  const { lang } = await params;
  const t = getContent(lang);
  const p = t.pathshaalaPage;

  return (
    <>
      <section
        className="page-head page-head--img ps-hero"
        style={{ "--img": "url('/images/stock/gram-sabha.jpg')" }}
      >
        <div className="container ps-hero-grid">
          <div className="ps-hero-copy">
            <p className="eyebrow fade-in">{p.eyebrow}</p>
            <h1><Words text={p.title} /></h1>
            <p className="lead fade-in" style={{ "--d": "240ms" }}>{p.sub}</p>
          </div>
        </div>
      </section>

      <PathShaalaBrowser lang={lang} t={t} categories={pathshaalaCategories} videos={pathshaalaVideos} />

      <CtaBand t={t} />
    </>
  );
}
