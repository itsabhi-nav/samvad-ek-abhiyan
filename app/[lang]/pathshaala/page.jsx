import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { getPathshaalaCategories, getPathshaalaVideos } from "@/lib/store";
import { breadcrumbSchema, collectionPageSchema, videoObjectSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Words from "@/components/Words";
import Reveal from "@/components/Reveal";
import PathShaalaBrowser from "@/components/PathShaalaBrowser";
import CtaBand from "@/components/CtaBand";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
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
  const t = await getSiteContent(lang);
  const p = t.pathshaalaPage;
  const categories = await getPathshaalaCategories();
  const videos = await getPathshaalaVideos();
  const breadcrumbs = [
    { name: t.ui2.home, path: `/${lang}` },
    { name: t.nav.find((n) => n.href === "/pathshaala")?.label ?? "Pathshaala", path: `/${lang}/pathshaala` },
  ];
  const structuredData = [
    collectionPageSchema({ lang, name: p.title, description: p.metaDesc, path: "/pathshaala" }),
    breadcrumbSchema(breadcrumbs),
    ...videos.map((video) => videoObjectSchema({ lang, video })),
  ];

  return (
    <>
      <JsonLd data={structuredData} />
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

      <PathShaalaBrowser lang={lang} t={t} categories={categories} videos={videos} />

      <CtaBand t={t} />
    </>
  );
}
