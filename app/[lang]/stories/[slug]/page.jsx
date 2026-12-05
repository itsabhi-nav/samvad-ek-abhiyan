import Link from "next/link";
import { notFound } from "next/navigation";
import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { getStory, getStories, getStoryCategories, resolveAuthor } from "@/lib/store";
import { formatDate } from "@/lib/stories";
import { readableStoryParagraphs, storyReadMinutes } from "@/lib/story-text";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import StoryCard from "@/components/StoryCard";
import AuthorCard from "@/components/AuthorCard";
import SubscribeStrip from "@/components/SubscribeStrip";
import ShareBar from "@/components/ShareBar";
import StoryGallery from "@/components/StoryGallery";
import CtaBand from "@/components/CtaBand";
import AdStrip from "@/components/AdStrip";
import Reveal from "@/components/Reveal";
import { ArrowLeft, ArrowRight } from "@/components/Icons";

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;
  const s = await getStory(slug);
  if (!s) return {};
  const t = await getSiteContent(lang);
  const author = await resolveAuthor(t, s.authorId, lang);
  const categories = await getStoryCategories();
  const cat = categories.find((c) => c.id === s.category);
  return pageMetadata({
    lang,
    title: s.title[lang],
    description: s.excerpt[lang],
    path: `/stories/${slug}`,
    image: s.image,
    imageAlt: s.title[lang],
    type: "article",
    publishedTime: s.date,
    modifiedTime: s.date,
    authors: [author.name],
    section: cat?.name?.[lang] ?? s.category,
  });
}

export default async function Story({ params }) {
  const { lang, slug } = await params;
  const s = await getStory(slug);
  if (!s) notFound();
  const t = await getSiteContent(lang);
  const categories = await getStoryCategories();
  const cat = categories.find((c) => c.id === s.category) || { id: s.category, name: { hi: s.category, en: s.category } };
  const author = await resolveAuthor(t, s.authorId, lang);
  const all = await getStories();
  const idx = all.findIndex((x) => x.slug === s.slug);
  const next = all.length > 1 ? all[(idx + 1) % all.length] : null;
  const related = all.filter((x) => x.slug !== s.slug).sort((a) => (a.category === s.category ? -1 : 1)).slice(0, 3);
  const body = readableStoryParagraphs(s.body[lang] || s.body.en || s.body.hi || [], lang);
  const gallery = Array.isArray(s.gallery) ? s.gallery.filter((photo) => photo?.src) : [];
  const storiesLabel = t.nav.find((n) => n.href === "/stories")?.label ?? "Stories";
  const breadcrumbs = [
    { name: t.ui2.home, path: `/${lang}` },
    { name: storiesLabel, path: `/${lang}/stories` },
    { name: s.title[lang], path: `/${lang}/stories/${s.slug}` },
  ];

  return (
    <article className="story-detail">
      <JsonLd
        data={[
          articleSchema({ lang, story: s, author, categoryName: cat.name[lang] }),
          breadcrumbSchema(breadcrumbs),
        ]}
      />
      <header className="article-hero">
        <div className="article-hero-media"><img src={s.image} alt={s.title[lang]} fetchPriority="high" style={{ objectPosition: s.position }} /></div>
        <div className="article-hero-veil" />
        <div className="container article-hero-inner">
          <Link className="back-link" href={`/${lang}/stories`}><ArrowLeft />{t.ui2.backStories}</Link>
          <Link className="tag tag--accent" href={`/${lang}/stories?topic=${cat.id}`}>{cat.name[lang]}</Link>
          <h1>{s.title[lang]}</h1>
          <p className="lead">{s.excerpt[lang]}</p>
          <div className="byline">
            <img src={author.photo} alt={author.name} width="44" height="44" />
            <div>
              <strong>{author.name}</strong>
              <span className="readout">{formatDate(s.date, lang)}</span>
              <span className="readout">{storyReadMinutes(s, lang)} {t.ui2.readMin}</span>
            </div>
          </div>
          {gallery.length > 0 && <a className="story-gallery-jump" href="#story-gallery">{lang === "hi" ? "तस्वीरें देखें" : "View photos"} <span aria-hidden="true">↓</span></a>}
        </div>
      </header>

      <div className="light article-wrap story-detail-wrap"><div className="container article-layout">
        <aside className="article-side"><ShareBar title={s.title[lang]} t={t} /></aside>
        <div className="article-body story-detail-body">
          {body[0] && <p className="dropcap">{body[0]}</p>}
          {s.quote?.[lang] && <blockquote>{s.quote[lang]}</blockquote>}
          {gallery.length > 0 && <StoryGallery photos={gallery} lang={lang} />}
          {body.slice(1).map((p, i) => <p key={i}>{p}</p>)}
          <AuthorCard author={author} t={t} lang={lang} bio={author.text} />
          <div className="article-end-actions">
            <SubscribeStrip t={t} className="strip--article" />
            <AdStrip lang={lang} base={`/${lang}`} content={t.advertise} compact embedded />
          </div>
        </div>
      </div></div>

      <section className="section light">
        <div className="container">
          <div className="section-head"><Reveal><h2>{t.ui2.related}</h2></Reveal></div>
          <div className="story-grid story-grid--3">
            {related.map((r, i) => <Reveal key={r.slug} delay={i * 0.08}><StoryCard story={r} lang={lang} t={t} variant="tile" categories={categories} /></Reveal>)}
          </div>
        </div>
      </section>

      {next && (
        <Link href={`/${lang}/stories/${next.slug}`} className="next-story">
          <div className="next-media"><img src={next.image} alt={next.title[lang]} loading="lazy" style={{ objectPosition: next.position }} /></div>
          <div className="container next-inner">
            <span className="label">{t.ui2.nextStory}</span>
            <h2>{next.title[lang]}<ArrowRight /></h2>
          </div>
        </Link>
      )}

      <CtaBand t={t} />
    </article>
  );
}
