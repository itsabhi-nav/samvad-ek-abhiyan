"use client";
import Link from "next/link";
import Reveal from "./Reveal";
import { ArrowUpRight } from "./Icons";

export default function AdStrip({ lang, base, content, compact = false, embedded = false }) {
  if (!content) return null;
  const compactCopy = lang === "hi"
    ? { label: "विज्ञापन", title: "संवाद में विज्ञापन दें", action: "विकल्प देखें" }
    : { label: "Advertising", title: "Advertise in Samvad", action: "View options" };
  const card = (
    <Reveal>
      <Link className="ad-strip" href={`${base}/advertise`}>
        <span className="ad-strip-label">{compact ? compactCopy.label : (lang === "hi" ? "विज्ञापन अवसर" : "Advertising opportunity")}</span>
        <span className="ad-strip-copy">
          <strong>{compact ? compactCopy.title : content.stripTitle}</strong>
          {!compact && <span>{content.stripText}</span>}
        </span>
        <span className="ad-strip-action">{compact ? compactCopy.action : content.stripCta}<ArrowUpRight /></span>
      </Link>
    </Reveal>
  );
  if (embedded) {
    return (
      <Reveal className="strip strip--article ad-strip--article">
        <div className="strip-text">
          <strong>{lang === "hi" ? "संवाद में विज्ञापन दें" : "Advertise in Samvad"}</strong>
          <span>{lang === "hi" ? "पत्रिका में अपने ब्रांड के लिए जगह देखें." : "Place your brand in the magazine."}</span>
        </div>
        <Link className="btn btn--primary" href={`${base}/advertise`}>
          {lang === "hi" ? "विकल्प देखें" : "View options"}
          <ArrowUpRight />
        </Link>
      </Reveal>
    );
  }
  return (
    <section className={`ad-strip-section${compact ? " ad-strip-section--compact" : ""}`} aria-label={content.stripTitle}>
      <div className="container">
        {card}
      </div>
    </section>
  );
}
