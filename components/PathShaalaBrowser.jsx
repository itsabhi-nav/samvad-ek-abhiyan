"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { SearchIcon, ArrowRight, ArrowUpRight } from "./Icons";

function VideoCard({ video, category, lang, t, playing, onPlay }) {
  const embed = `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1`;
  const watch = `https://www.youtube.com/watch?v=${video.youtubeId}`;
  const thumbnail = `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`;

  return (
    <article className="ps-card">
      <div className="ps-card-stage">
        {playing ? (
          <iframe
            src={embed}
            title={video.title[lang]}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button className={`ps-cover ps-cover--${video.category}`} type="button" onClick={onPlay} aria-label={`${t.pathshaalaPage.play}: ${video.title[lang]}`}>
            <img className="ps-cover-image" src={thumbnail} alt={video.title[lang]} loading="lazy" />
            <span className="ps-cover-grid" aria-hidden="true" />
            <span className="ps-cover-source">{t.pathshaalaPage.youtubeBadge}</span>
            <span className="ps-play" aria-hidden="true">
              <svg viewBox="0 0 16 16" fill="currentColor"><path d="M5.5 3.3a.7.7 0 0 1 1.06-.6l6.1 4.7a.7.7 0 0 1 0 1.2l-6.1 4.7a.7.7 0 0 1-1.06-.6V3.3Z" /></svg>
            </span>
          </button>
        )}
      </div>
      <div className="ps-card-body">
        <div className="ps-card-meta">
          <span className="tag">{category?.name?.[lang] ?? video.category}</span>
          <span className="num">{video.minutes} {t.pathshaalaPage.minutes}</span>
        </div>
        <h2>{video.title[lang]}</h2>
        <p>{video.description[lang]}</p>
        <div className="ps-card-actions">
          {!playing && (
            <button className="link ps-play-link" type="button" onClick={onPlay}>{t.pathshaalaPage.play}<ArrowRight /></button>
          )}
          <a className="link" href={watch} target="_blank" rel="noopener noreferrer">{t.pathshaalaPage.watch}<ArrowUpRight /></a>
        </div>
      </div>
    </article>
  );
}

function Browser({ lang, t, categories, videos }) {
  const params = useSearchParams();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [active, setActive] = useState(null);

  useEffect(() => {
    const value = params.get("category");
    if (value && categories.some((c) => c.id === value)) setCat(value);
  }, [params, categories]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const activeCategory = cat === "all" ? null : catMap.get(cat) || null;
  const countFor = (id) => videos.filter((v) => v.category === id).length;
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pool = activeCategory ? videos.filter((v) => v.category === activeCategory.id) : videos;
    return [...pool]
      .sort((a, b) => (activeCategory ? a.order - b.order : a.category.localeCompare(b.category) || a.order - b.order))
      .filter((x) => !s || `${x.title[lang]} ${x.description[lang]}`.toLowerCase().includes(s));
  }, [videos, activeCategory, q, lang]);

  const pills = [
    { id: "all", name: { hi: t.pathshaalaPage.all, en: t.pathshaalaPage.all }, count: videos.length },
    ...categories.map((c) => ({ ...c, count: countFor(c.id) })),
  ];

  return (
    <>
      <div className="filter-bar filter-bar--compact">
        <div className="container filter-inner">
          <LayoutGroup id="ps-pills">
            <div className="pills" role="tablist" aria-label={t.pathshaalaPage.title}>
              {pills.map((c) => (
                <button key={c.id} role="tab" aria-selected={cat === c.id} className="pill" onClick={() => { setCat(c.id); setActive(null); }}>
                  {cat === c.id && <motion.span layoutId="ps-pill-bg" className="pill-bg" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span>{c.name[lang]}</span>
                  <span className="pill-count num">{c.count}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
          <div className="filter-tools">
            <label className="search-field">
              <SearchIcon />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.pathshaalaPage.search} aria-label={t.pathshaalaPage.search} />
            </label>
          </div>
        </div>
      </div>

      <div className="container ps-body">
        {activeCategory && (
          <div className="ps-category-head">
            <span className="label">{t.pathshaalaPage.categoryLabel}</span>
            <h2>{activeCategory.name[lang]}</h2>
            <p>{activeCategory.blurb[lang]}</p>
          </div>
        )}
        <p className="results-count readout">{list.length} {t.pathshaalaPage.lessons}</p>

        <motion.div layout className="ps-grid">
          <AnimatePresence mode="popLayout">
            {list.map((v, i) => (
              <motion.div key={v.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}>
                <VideoCard video={v} category={catMap.get(v.category)} lang={lang} t={t} playing={active === v.id} onPlay={() => setActive(v.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="empty-note">{t.pathshaalaPage.empty}</p>}
      </div>
    </>
  );
}

export default function PathShaalaBrowser(props) {
  return <Suspense fallback={null}><Browser {...props} /></Suspense>;
}
