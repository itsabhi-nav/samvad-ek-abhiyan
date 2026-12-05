import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { getStories, getStoryCategories } from "@/lib/store";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Words from "@/components/Words";
import StoriesBrowser from "@/components/StoriesBrowser";
import CtaBand from "@/components/CtaBand";
import AdStrip from "@/components/AdStrip";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  return pageMetadata({ lang, title: t.storiesPage.title, description: t.storiesPage.sub, path: "/stories", image: "/images/stock/voters.jpg" });
}

export default async function Stories({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const list = await getStories();
  const categories = await getStoryCategories();
  const storiesLabel = t.nav.find((n) => n.href === "/stories")?.label ?? "Stories";
  const structuredData = [
    collectionPageSchema({
      lang,
      name: t.storiesPage.title,
      description: t.storiesPage.sub,
      path: "/stories",
      items: list.map((s) => ({ name: s.title[lang], url: `/${lang}/stories/${s.slug}` })),
    }),
    breadcrumbSchema([
      { name: t.ui2.home, path: `/${lang}` },
      { name: storiesLabel, path: `/${lang}/stories` },
    ]),
  ];
  return (
    <>
      <JsonLd data={structuredData} />
      <section className="page-head page-head--img" style={{ "--img": "url(/images/stock/voters.jpg)" }}>
        <div className="container">
          <h1><Words text={t.storiesPage.title} /></h1>
          <p className="lead fade-in" style={{ "--d": "240ms" }}>{t.storiesPage.sub}</p>
        </div>
      </section>
      <StoriesBrowser lang={lang} t={t} stories={list} categories={categories} />
      <AdStrip lang={lang} base={`/${lang}`} content={t.advertise} compact />
      <CtaBand t={t} />
    </>
  );
}
