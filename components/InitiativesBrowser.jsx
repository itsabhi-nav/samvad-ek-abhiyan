"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { SearchIcon, ArrowUpRight } from "./Icons";

function Browser({ lang, t, initiatives, categories }) {
  const params = useSearchParams();
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(6);

  useEffect(() => {
    const value = params.get("category");
    if (value && categories.some((c) => c.id === value)) setCat(value);
  }, [params, categories]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return initiatives.filter(
      (x) => (cat === "all" || x.category === cat) &&
        (!s || `${x.title[lang]} ${x.excerpt[lang]}`.toLowerCase().includes(s))
    );
  }, [initiatives, cat, q, lang]);

  const pills = [
    { id: "all", name: { hi: t.initiativesPage.all, en: t.initiativesPage.all }, count: initiatives.length },
    ...categories.map((c) => ({ ...c, count: initiatives.filter((x) => x.category === c.id).length })),
  ];
  const shown = list.slice(0, limit);

  return (
    <>
      <div className="filter-bar filter-bar--compact">
        <div className="container filter-inner">
          <LayoutGroup id="ini-pills">
            <div className="pills" role="tablist" aria-label={t.initiativesPage.title}>
              {pills.map((c) => (
                <button key={c.id} role="tab" aria-selected={cat === c.id} className="pill" onClick={() => { setCat(c.id); setLimit(6); }}>
                  {cat === c.id && <motion.span layoutId="ini-pill-bg" className="pill-bg" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                  <span>{c.name[lang]}</span>
                  <span className="pill-count num">{c.count}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
          <div className="filter-tools">
            <label className="search-field">
              <SearchIcon />
              <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(6); }} placeholder={t.initiativesPage.search} aria-label={t.initiativesPage.search} />
            </label>
          </div>
        </div>
      </div>

      <div className="container stories-body">
        <p className="results-count readout">{list.length} {list.length === 1 ? t.initiativesPage.resultOne : t.initiativesPage.results}</p>

        <motion.div layout className="ini-grid">
          <AnimatePresence mode="popLayout">
            {shown.map((x, i) => {
              const c = categories.find((k) => k.id === x.category) ?? categories[0];
              return (
                <motion.article key={x.slug} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }} className="ini-card">
                  <Link className="ini-card-link" href={`/${lang}/initiatives/${x.slug}`}>
                    <div className="ini-card-media">
                      <img src={x.image} alt={x.title[lang]} loading="lazy" />
                      <span className="ini-card-index num">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="ini-card-body">
                      <span className="story-cat">{c.name[lang]}</span>
                      <h2>{x.title[lang]}</h2>
                      <p>{x.excerpt[lang]}</p>
                      <span className="ini-card-cta">{t.initiativesPage.read}<ArrowUpRight /></span>
                    </div>
                  </Link>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>

        {list.length === 0 && <p className="empty-note">{t.initiativesPage.empty}</p>}
        {list.length > shown.length && (
          <div className="more"><button className="btn btn--ghost btn--lg" onClick={() => setLimit((l) => l + 6)}>{t.ui2.loadMore}</button></div>
        )}
      </div>
    </>
  );
}

export default function InitiativesBrowser(props) {
  return <Suspense fallback={null}><Browser {...props} /></Suspense>;
}
