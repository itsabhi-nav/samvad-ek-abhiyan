"use client";
import Link from "next/link";
import Reveal from "./Reveal";
import { ArrowUpRight } from "./Icons";

export default function ExploreGrid({ lang, base }) {
  const copy = lang === "hi"
    ? {
        title: "संवाद के और पहलू",
        sub: "संवाद की सोच को कार्रवाई, सीख और साझेदारी में आगे बढ़ाएं।",
        cards: [
          { href: "/initiatives", image: "/images/stock/gram-sabha.jpg", position: "50% 55%", kicker: "कार्य पहल", title: "पहल", text: "संसद, पंचायत और डिजिटल ग्राम विकास से जुड़े कार्य देखें।", action: "पहलें देखें" },
          { href: "/pathshaala", image: "/images/stock/school.jpg", position: "50% 50%", kicker: "सीखने की जगह", title: "पाठशाला", text: "संविधान और पंचायती राज को सरल वीडियो पाठों से समझें।", action: "सीखना शुरू करें" },
          { href: "/advertise", image: "/images/stock/ad-partners.jpg", position: "50% 50%", kicker: "साझेदारी", title: "विज्ञापन और सहयोग", text: "समुदाय तक पहुँचने और संवाद के साथ काम करने के अवसर।", action: "सहयोग देखें" },
        ],
      }
    : {
        title: "Explore Samvad",
        sub: "Take the conversation forward through action, learning and partnership.",
        cards: [
          { href: "/initiatives", image: "/images/stock/gram-sabha.jpg", position: "50% 55%", kicker: "On the ground", title: "Initiatives", text: "Explore our work on parliamentary reform and digital village development.", action: "View initiatives" },
          { href: "/pathshaala", image: "/images/stock/school.jpg", position: "50% 50%", kicker: "Learn simply", title: "PathShaala", text: "Understand Parliament, the Constitution and Panchayati Raj through video lessons.", action: "Start learning" },
          { href: "/advertise", image: "/images/stock/ad-partners.jpg", position: "50% 50%", kicker: "Work together", title: "Advertise & Partner", text: "Reach an engaged public audience through meaningful collaboration.", action: "Explore partnerships" },
        ],
      };

  return (
    <section className="section explore-section">
      <div className="container">
        <div className="section-head">
          <Reveal><h2>{copy.title}</h2><p>{copy.sub}</p></Reveal>
        </div>
        <div className="explore-grid">
          {copy.cards.map((card, i) => (
            <Reveal key={card.href} delay={i * 0.08}>
              <Link className="explore-card" href={`${base}${card.href}`}>
                <div className="explore-card-media">
                  <img src={card.image} alt="" loading="lazy" style={{ objectPosition: card.position }} />
                  <div className="explore-card-shade" />
                </div>
                <div className="explore-card-content">
                  <span className="explore-kicker">{card.kicker}</span>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                  <span className="explore-action">{card.action}<ArrowUpRight /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
