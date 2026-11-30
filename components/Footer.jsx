import Link from "next/link";
import { site } from "@/lib/content";
import { categories } from "@/lib/stories";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon } from "./Icons";

export default function Footer({ lang, t }) {
  const base = `/${lang}`;
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Link href={base} className="brand" aria-label={t.brand.name}>
              <img className="brand-logo" src="/images/logo.png" alt="" width="88" height="64" />
              <span className="brand-text"><b>{t.brand.name}</b><span>{t.brand.tag}</span></span>
            </Link>
          </div>
          <p className="footer-tag footer-tag--statement">{t.footer.tag}</p>
        </div>

        <div className="footer-grid">
          <div>
            <h4>{t.footer.explore}</h4>
            <ul>
              <li><Link href={base}>{lang === "hi" ? "मुख्य पृष्ठ" : "Home"}</Link></li>
              {t.nav.map((n) => <li key={n.href}><Link href={base + n.href}>{n.label}</Link></li>)}
              <li><Link href={`${base}/advertise`}>{lang === "hi" ? "विज्ञापन दें" : "Advertise"}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t.footer2.topics}</h4>
            <ul>{categories.map((c) => <li key={c.id}><Link href={`${base}/stories?topic=${c.id}`}>{c.name[lang]}</Link></li>)}</ul>
          </div>
          <div>
            <h4>{t.footer.reach}</h4>
            <ul>
              <li><a href={`mailto:${site.email}`}>{site.email}</a></li>
              <li><a href={`tel:+${site.phoneRaw}`} className="num">{site.phone}</a></li>
              <li><address className="footer-address">{site.address[lang].map((l) => <span key={l}>{l}</span>)}</address></li>
              <li className="footer-social" aria-label="Social media">
                <a className="footer-social-btn" href={site.social.twitter} target="_blank" rel="noopener noreferrer" aria-label="X / Twitter"><XIcon /></a>
                <a className="footer-social-btn" href={site.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon /></a>
                <a className="footer-social-btn" href={site.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><FacebookIcon /></a>
                <a className="footer-social-btn" href={`https://wa.me/${site.phoneRaw}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsAppIcon /></a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-base">
          <span>© {new Date().getFullYear()} {t.brand.name} – {t.brand.tag}. {t.footer.rights}.</span>
          <span>{t.footer.rni}: {site.rni}</span>
          {site.codewizardUrl ? (
            <a href={site.codewizardUrl} target="_blank" rel="noopener noreferrer" className="footer-credit">
              {lang === "hi" ? "डिज़ाइन और विकास: CodeWizard" : "Designed and developed by CodeWizard"}
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
