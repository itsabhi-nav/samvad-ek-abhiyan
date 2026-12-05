import { getSiteContent } from "@/lib/store";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbSchema, webPageSchema } from "@/lib/schema";
import JsonLd from "@/components/JsonLd";
import Words from "@/components/Words";
import credits from "@/public/images/stock/credits.json";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  return pageMetadata({ lang, title: t.ui2.photoCredits, description: t.ui2.photoCredits, path: "/credits", noindex: false });
}

export default async function Credits({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const structuredData = [
    webPageSchema({ lang, name: t.ui2.photoCredits, path: "/credits" }),
    breadcrumbSchema([
      { name: t.ui2.home, path: `/${lang}` },
      { name: t.ui2.photoCredits, path: `/${lang}/credits` },
    ]),
  ];
  return (
    <>
      <JsonLd data={structuredData} />
      <section className="page-head"><div className="container"><h1><Words text={t.ui2.photoCredits} /></h1></div></section>
      <section className="section light">
        <div className="container">
          <ul className="credits">
            {Object.entries(credits).map(([k, c]) => (
              <li key={k}>
                <img src={`/images/stock/${k}.jpg`} alt="" loading="lazy" />
                <div>
                  <strong>{c.title}</strong>
                  <span className="readout">{c.artist}, {c.license}</span>
                  <a className="link" href={c.page} target="_blank" rel="noopener">Wikimedia Commons</a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
