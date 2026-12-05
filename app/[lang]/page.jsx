import Link from "next/link";
import { getSiteContent, getStories, getStoryCategories, getSetting, issueMetaFor } from "@/lib/store";
import Hero from "@/components/Hero";
import Standard from "@/components/Standard";
import SubscribeStrip from "@/components/SubscribeStrip";
import ScrollWords from "@/components/ScrollWords";
import StoryCard from "@/components/StoryCard";
import FocusShowcase from "@/components/FocusShowcase";
import MagazineShelf from "@/components/MagazineShelf";
import TopicsBento from "@/components/TopicsBento";
import ExploreGrid from "@/components/ExploreGrid";
import AdStrip from "@/components/AdStrip";
import CtaBand from "@/components/CtaBand";
import Reveal from "@/components/Reveal";
import { ArrowRight } from "@/components/Icons";

export default async function Home({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const stories = await getStories();
  const categories = await getStoryCategories();
  const selectedTopicIds = await getSetting("homepageTopics");
  const homeTopics = Array.isArray(selectedTopicIds) ? categories.filter((category) => selectedTopicIds.includes(category.id)).slice(0, 6) : categories.slice(0, 6);
  const base = `/${lang}`;
  const latest = t.issues[0];
  const top = [...stories].sort((a, b) =>
    Number(!!b.featured) - Number(!!a.featured) || (b.date || "").localeCompare(a.date || "")
  ).slice(0, 5);
  const year = latest ? issueMetaFor(latest).year : null;
  const quarters = [1, 2, 3, 4].map((q) => ({ q, state: latest && t.issues.some((i) => { const m = issueMetaFor(i); return m.year === year && m.q === q; }) ? "live" : "soon" }));

  return (
    <>
      <Hero lang={lang} t={t} issues={t.issues} />

      <section className="section section--statement">
        <div className="container">
          <ScrollWords text={t.statement} />
        </div>
      </section>

      {top.length > 0 && <section className="section light">
        <div className="container">
          <div className="section-head">
            <Reveal>
              <h2>{t.latest.title}</h2>
              <p>{t.latest.sub}</p>
            </Reveal>
            <Reveal delay={0.1} className="head-cta">
              <Link className="btn btn--dark" href={`${base}/stories`}>{t.latest.cta}<ArrowRight /></Link>
            </Reveal>
          </div>
          <div className="latest-grid">
            {top[0] ? (
              <>
                <Reveal><span className="tag tag--accent latest-tag">{t.ui2.latestStory}</span><StoryCard story={top[0]} lang={lang} t={t} variant="feature" priority categories={categories} /></Reveal>
                <div className="latest-rows">
                  {top.slice(1).map((s, i) => (
                    <Reveal key={s.slug} delay={0.08 * (i + 1)}><StoryCard story={s} lang={lang} t={t} variant="row" categories={categories} /></Reveal>
                  ))}
                </div>
              </>
            ) : (
              <p className="empty-note">{t.storiesPage.empty}</p>
            )}
          </div>
          <div className="section-foot">
            <Link className="btn btn--dark btn--lg" href={`${base}/stories`}>{t.latest.cta}<ArrowRight /></Link>
          </div>
        </div>
      </section>}

      <section className="strip-section"><div className="container"><SubscribeStrip t={t} /></div></section>

      <FocusShowcase
        title={t.focusShow.title}
        items={t.focus.items}
        images={[
          { src: "/images/stock/gram-sabha.jpg", position: "50% 55%" },
          { src: "/images/stock/parliament.jpg", position: "50% 50%" },
          { src: "/images/stock/wheat.jpg", position: "40% 50%" },
        ]}
      />

      <section className="section section--shelf">
        <MagazineShelf lang={lang} t={t} issues={t.issues} quarters={quarters} />
      </section>
      <AdStrip lang={lang} base={base} content={t.advertise} />

      {homeTopics.length > 0 && <section className="section light">
        <div className="container">
          <div className="section-head">
            <Reveal><h2>{t.topics.title}</h2><p>{t.topics.sub}</p></Reveal>
          </div>
          <TopicsBento lang={lang} t={t} categories={homeTopics} stories={stories} />
        </div>
      </section>}

      <Standard t={t} />

      <ExploreGrid lang={lang} base={base} />

      <CtaBand t={t} />
    </>
  );
}
