import Link from "next/link";
import { notFound } from "next/navigation";
import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { getInitiative, getInitiativeCategories, getInitiatives } from "@/lib/store";
import { breadcrumbSchema, creativeWorkSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Words from "@/components/Words";
import Reveal from "@/components/Reveal";
import ShareBar from "@/components/ShareBar";
import CtaBand from "@/components/CtaBand";
import AdStrip from "@/components/AdStrip";
import SubscribeStrip from "@/components/SubscribeStrip";
import { ArrowLeft, ArrowUpRight, WhatsAppIcon } from "@/components/Icons";
import { initiativeDocument } from "@/lib/initiative-document";

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const x = await getInitiative(slug);
  if (!x) return {};
  return pageMetadata({
    lang,
    title: x.title[lang],
    description: x.excerpt[lang],
    path: `/initiatives/${slug}`,
    image: x.image,
    imageAlt: x.title[lang],
    type: "article",
  });
}

export default async function InitiativeDetail({ params }) {
  const { lang, slug } = await params;
  const x = await getInitiative(slug);
  if (!x) notFound();
  const document = initiativeDocument(x.document, lang);

  const t = await getSiteContent(lang);
  const p = t.initiativesPage;
  const f = p.enquire;
  const categories = await getInitiativeCategories();
  const c = categories.find((k) => k.id === x.category) || { id: x.category, name: { hi: x.category, en: x.category } };
  const all = await getInitiatives();
  const related = all.filter((k) => k.slug !== x.slug && k.category === x.category).slice(0, 3);
  const fallback = all.filter((k) => k.slug !== x.slug && !related.includes(k)).slice(0, 3 - related.length);
  const cards = [...related, ...fallback];
  const initiativesLabel = t.nav.find((n) => n.href === "/initiatives")?.label ?? "Initiatives";
  const breadcrumbs = [
    { name: t.ui2.home, path: `/${lang}` },
    { name: initiativesLabel, path: `/${lang}/initiatives` },
    { name: x.title[lang], path: `/${lang}/initiatives/${x.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={[
          creativeWorkSchema({ lang, initiative: x, categoryName: c.name[lang] }),
          breadcrumbSchema(breadcrumbs),
        ]}
      />
      <section className="page-head page-head--img ini-detail-hero" style={{ "--img": `url(${x.image})` }}>
        <div className="container ini-detail-grid">
          <div className="ini-detail-copy">
            <Link className="back-link" href={`/${lang}/initiatives`}><ArrowLeft />{p.back}</Link>
            <span className="tag tag--accent">{c.name[lang]}</span>
            <h1><Words text={x.title[lang]} /></h1>
            <p className="lead fade-in" style={{ "--d": "240ms" }}>{x.excerpt[lang]}</p>
          </div>
        </div>
      </section>

      <section className="section light article-wrap">
        <div className="container article-layout">
          <aside className="article-side">
            <ShareBar title={x.title[lang]} t={t} />
          </aside>
          <div className="article-body">
            {x.body[lang].map((para, i) => <p key={i} className={i === 0 ? "dropcap" : undefined}>{para}</p>)}
            {document && (
              <p><a className="btn btn--primary" href={document.href} target="_blank" rel="noopener noreferrer">
                {document.label || (lang === "hi" ? "पीडीएफ देखें" : "View PDF")} <ArrowUpRight />
              </a></p>
            )}
            {x.gallery?.length > 0 && (
              <div className="ini-gallery">
                <span className="label">{p.galleryTitle}</span>
                <div className="ini-gallery-grid">
                  {x.gallery.map((item) => (
                    <figure key={item.src}>
                      <img src={item.src} alt={item.caption[lang]} loading="lazy" />
                      <figcaption>{item.caption[lang]}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
            <div className="article-end-actions">
              <SubscribeStrip t={t} className="strip--article" />
              <AdStrip lang={lang} base={`/${lang}`} content={t.advertise} compact embedded />
            </div>
          </div>
        </div>
      </section>

      <section className="ini-ask">
        <div className="container ini-end-actions">
          <Reveal className="ini-ask-strip">
            <div>
              <p className="ini-eyebrow">{f.eyebrow}</p>
              <h2>{lang === "hi" ? "इस पहल को आगे बढ़ाने में साथ दें" : "Want to take this initiative forward?"}</h2>
              <p>{lang === "hi" ? "सवाल, सहयोग या स्वयंसेवा के लिए सीधे हमारी टीम से बात करें." : "Talk directly with our team about a question, collaboration or volunteering."}</p>
            </div>
            <a
              className="btn btn--primary btn--lg"
              href={`https://wa.me/${t.site.phoneRaw}?text=${encodeURIComponent(`${lang === "hi" ? "नमस्ते" : "Hello"} — ${x.title[lang]}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon />{f.waButton}
            </a>
          </Reveal>
        </div>
      </section>

      {cards.length > 0 && (
        <section className="section light">
          <div className="container">
            <div className="section-head section-head--tight">
              <h2>{p.related}</h2>
            </div>
            <div className="ini-related-grid">
              {cards.map((k, i) => (
                <Reveal key={k.slug} delay={i * 0.06}>
                  <Link className="ini-related-card" href={`/${lang}/initiatives/${k.slug}`}>
                    <div className="ini-related-media"><img src={k.image} alt={k.title[lang]} loading="lazy" /></div>
                    <span className="story-cat">{categories.find((c) => c.id === k.category)?.name?.[lang] ?? k.category}</span>
                    <h3>{k.title[lang]}</h3>
                    <span className="ini-card-cta">{p.read}<ArrowUpRight /></span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand t={t} />
    </>
  );
}
