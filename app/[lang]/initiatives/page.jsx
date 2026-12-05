import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { getInitiativeCategories, getInitiatives } from "@/lib/store";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Words from "@/components/Words";
import Reveal from "@/components/Reveal";
import InitiativesBrowser from "@/components/InitiativesBrowser";
import CtaBand from "@/components/CtaBand";
import AdStrip from "@/components/AdStrip";
import { WhatsAppIcon } from "@/components/Icons";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  return pageMetadata({
    lang,
    title: t.initiativesPage.metaTitle,
    description: t.initiativesPage.metaDesc,
    path: "/initiatives",
    image: "/images/stock/village-road.jpg",
    imageAlt: t.initiativesPage.title,
  });
}

export default async function Initiatives({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const p = t.initiativesPage;
  const f = p.enquire;
  const list = await getInitiatives();
  const categories = await getInitiativeCategories();
  const wa = `https://wa.me/${t.site.phoneRaw}?text=${encodeURIComponent(`${f.title} — ${t.site.url}/initiatives`)}`;
  const initiativesLabel = t.nav.find((n) => n.href === "/initiatives")?.label ?? "Initiatives";
  const structuredData = [
    collectionPageSchema({
      lang,
      name: p.title,
      description: p.metaDesc,
      path: "/initiatives",
      items: list.map((x) => ({ name: x.title[lang], url: `/${lang}/initiatives/${x.slug}` })),
    }),
    breadcrumbSchema([
      { name: t.ui2.home, path: `/${lang}` },
      { name: initiativesLabel, path: `/${lang}/initiatives` },
    ]),
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <section
        className="page-head page-head--img ini-hero"
        style={{ "--img": "url('/images/stock/village-road.jpg')" }}
      >
        <div className="container ini-hero-grid">
          <div className="ini-hero-copy">
            <p className="eyebrow fade-in">{p.eyebrow}</p>
            <h1><Words text={p.title} /></h1>
            <p className="lead fade-in" style={{ "--d": "240ms" }}>{p.sub}</p>
            <dl className="ini-hero-stats fade-in" style={{ "--d": "340ms" }}>
              <div><dt>{p.statCount}</dt><dd className="num">{list.length}</dd></div>
              <div><dt>{p.statAreas}</dt><dd className="num">{categories.length}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <InitiativesBrowser lang={lang} t={t} initiatives={list} categories={categories} />

      <section className="ini-contact-strip">
        <div className="container ini-contact-inner">
          <Reveal className="ini-contact-copy">
            <h2>{p.contactTitle}</h2>
            <p>{p.contactText}</p>
          </Reveal>
          <Reveal delay={0.08} className="ini-contact-action">
            <a className="btn btn--primary btn--lg" href={wa} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon />{f.waButton}
            </a>
          </Reveal>
        </div>
      </section>

      <AdStrip lang={lang} base={`/${lang}`} content={t.advertise} compact />
      <CtaBand t={t} />
    </>
  );
}
