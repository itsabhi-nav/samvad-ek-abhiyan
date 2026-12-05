import Link from "next/link";
import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/Reveal";
import Words from "@/components/Words";
import AdPlacementPicker from "@/components/AdPlacementPicker";
import { ArrowUpRight, WhatsAppIcon } from "@/components/Icons";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  return pageMetadata({
    lang,
    title: t.advertise.metaTitle,
    description: t.advertise.metaDesc,
    path: "/advertise",
    image: "/images/stock/press.jpg",
    imageAlt: t.advertise.metaTitle,
  });
}

export default async function Advertise({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const a = t.advertise;
  const base = `/${lang}`;
  const structuredData = [
    webPageSchema({ lang, name: a.metaTitle, description: a.metaDesc, path: "/advertise" }),
    breadcrumbSchema([
      { name: t.ui2.home, path: `/${lang}` },
      { name: a.navLabel, path: `/${lang}/advertise` },
    ]),
  ];
  const latest = t.issues[0];
  const wa = `https://wa.me/${t.site.phoneRaw}?text=${encodeURIComponent(a.waMessage)}`;

  return (
    <>
      <JsonLd data={structuredData} />
      <section className="ad-hero">
        <div className="container ad-hero-grid">
          <div className="ad-hero-copy">
            <p className="ad-eyebrow fade-in">{a.heroEyebrow}</p>
            <h1><Words text={a.title} /></h1>
            <p className="lead fade-in" style={{ "--d": "240ms" }}>{a.sub}</p>
            <div className="hero-actions fade-in" style={{ "--d": "320ms" }}>
              <a className="btn btn--primary btn--lg" href={wa} target="_blank" rel="noopener">
                <WhatsAppIcon />{a.heroQuoteCta}
              </a>
              <a className="btn btn--ghost btn--lg" href="#placements">
                {a.exploreCta}<ArrowUpRight />
              </a>
            </div>
            <p className="ad-hero-terms">{a.heroTerms}</p>
          </div>

          <figure className="ad-specimen fade-in" style={{ "--d": "200ms" }}>
            <div className="ad-cover-stage">
              <span className="ad-cover-overline">{a.coverLabel}</span>
              <img src={latest.cover} alt={latest.title} width="680" height="900" />
              <span className="ad-cover-tag">{a.coverTag}</span>
            </div>
            <figcaption>{a.specimenArchiveLabel}: {latest.period} <Link href={`${base}/magazine`}>{a.ctaMagazine}</Link></figcaption>
          </figure>
        </div>
      </section>

      <section className="ad-offer" aria-label={a.offerTitle}>
        <div className="container ad-offer-grid">
          <div className="ad-offer-heading">
            <p>{a.offerLabel}</p>
            <h2>{a.offerTitle}</h2>
          </div>
          <div className="ad-offer-details">
            {a.offerDetails.map((detail) => (
              <div key={detail.title}>
                <h3>{detail.title}</h3>
                <p>{detail.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section ad-slots" id="placements">
        <div className="container">
          <Reveal className="ad-slots-head">
            <div><p className="ad-eyebrow">{a.placementEyebrow}</p><h2>{a.placementTitle}</h2></div>
            <p>{a.placementSub}</p>
          </Reveal>

          <AdPlacementPicker content={a} phone={t.site.phoneRaw} />
          <aside className="ad-planning" aria-label={a.planningTitle}>
            <div className="ad-planning-main">
              <h3>{a.planningTitle}</h3>
              <p>{a.planningSub}</p>
              <ol className="ad-planning-list">
                {a.planningPoints.map((point) => <li key={point}>{point}</li>)}
              </ol>
            </div>
            <div className="ad-planning-confirm">
              <h3>{a.planningConfirmTitle}</h3>
              <p>{a.planningConfirmText}</p>
            </div>
          </aside>
          <p className="ad-editorial">{a.editorialNote}</p>
        </div>
      </section>

      <section className="section light ad-readers">
        <div className="container ad-readers-grid">
          <Reveal className="ad-readers-head">
            <p className="ad-eyebrow">{a.readersEyebrow}</p>
            <h2>{a.readersTitle}</h2>
            <p>{a.readersSub}</p>
          </Reveal>
          <div className="ad-index">
            {a.readers.map((r, i) => (
              <Reveal as="article" key={r.t} className="ad-index-row" delay={i * 0.05}>
                <div className="ad-index-thumb">
                  <img src={r.img} alt={r.t} loading="lazy" style={{ objectPosition: r.pos }} />
                </div>
                <div className="ad-index-body">
                  <span className="ad-index-n num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{r.t}</h3>
                  <p>{r.x}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section light ad-close">
        <div className="container">
          <div className="ad-close-grid">
            <Reveal className="ad-close-head">
              <h2>{a.processTitle}</h2>
              <p>{a.processSub}</p>
            </Reveal>
            <ol className="ad-steps">
              {a.process.map((s, i) => (
                <Reveal as="li" key={s.n} className="ad-step" delay={i * 0.06}>
                  <span className="ad-step-n num">{s.n}</span>
                  <h3>{s.t}</h3>
                  <p>{s.x}</p>
                </Reveal>
              ))}
            </ol>
          </div>

          <div className="ad-enquire">
            <Reveal className="ad-enquire-copy">
              <h2>{a.ctaTitle}</h2>
              <p>{a.ctaText}</p>
            </Reveal>
            <Reveal className="ad-enquire-actions" delay={0.08}>
              <a className="btn btn--primary btn--lg" href={wa} target="_blank" rel="noopener">
                <WhatsAppIcon />{a.ctaButton}
              </a>
              <a className="ad-call" href={`tel:+${t.site.phoneRaw}`}>
                {a.ctaCallLabel} <span className="num">{t.site.phone}</span>
              </a>
              <p className="ad-enquire-note">{a.ctaNote}</p>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
