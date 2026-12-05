import { notFound } from "next/navigation";
import { Geist, Fraunces, Noto_Serif_Devanagari, Noto_Sans_Devanagari } from "next/font/google";
import "../../styles/globals.css";
import { LANGS } from "@/lib/content";
import { getSiteContent, getStories, getStoryCategories } from "@/lib/store";
import { getSiteUrl, pageMetadata } from "@/lib/seo";
import { organizationSchema, websiteSchema } from "@/lib/schema";
import Providers from "@/components/Providers";
import SmoothScroll from "@/components/SmoothScroll";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import Analytics from "@/components/Analytics";
import AnalyticsEvents from "@/components/AnalyticsEvents";

const geist = Geist({ subsets: ["latin"], variable: "--f-geist", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], axes: ["opsz", "SOFT"], variable: "--f-fraunces", display: "swap" });
const notoSerif = Noto_Serif_Devanagari({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600", "700"], variable: "--f-noto-serif", display: "swap", preload: false });
const notoSans = Noto_Sans_Devanagari({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600"], variable: "--f-noto-sans", display: "swap", preload: false });

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  const t = await getSiteContent(lang);
  const title = t.meta.title;
  const metadata = pageMetadata({
    lang,
    title,
    description: t.meta.description,
    imageAlt: lang === "hi" ? "संवाद – एक अभियान" : "Samvad – Ek Abhiyaan",
  });
  return {
    metadataBase: getSiteUrl(),
    ...metadata,
    title: { default: metadata.title || title, template: `%s | ${title}` },
    applicationName: title,
    authors: [{ name: title, url: getSiteUrl().toString() }],
    creator: title,
    publisher: title,
    category: "news",
    formatDetection: { email: false, address: false, telephone: false },
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title, statusBarStyle: "black-translucent" },
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION
        ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
        : {},
    },
    icons: {
      icon: [
        { url: "/favicon.png", type: "image/png", sizes: "256x256" },
      ],
      apple: "/favicon.png",
    },
  };
}

export const viewport = { themeColor: "#0e0c0b" };

export default async function RootLayout({ children, params }) {
  const { lang } = await params;
  if (!LANGS.includes(lang)) notFound();
  const t = await getSiteContent(lang);
  const stories = await getStories();
  const categories = await getStoryCategories();
  const catName = (id) => categories.find((c) => c.id === id)?.name?.[lang] ?? "";
  const fonts = [geist, fraunces, notoSerif, notoSans].map((f) => f.variable).join(" ");

  // Search index for the ⌘K palette
  const index = [
    { type: "page", title: lang === "hi" ? "मुख्य पृष्ठ" : "Home", href: "" },
    ...t.nav.map((n) => ({ type: "page", title: n.label, href: n.href })),
    ...stories.map((s) => ({ type: "story", title: s.title?.[lang] ?? s.title?.en ?? "", sub: catName(s.category), text: s.excerpt?.[lang] ?? s.excerpt?.en ?? "", href: `/stories/${s.slug}` })),
    ...t.issues.map((i) => ({ type: "issue", title: `${i.title} (${i.period})`, href: `/magazine/${i.id}` })),
  ];

  return (
    <html lang={lang} className={fonts}>
      <body className={`lang-${lang}`}>
        <JsonLd data={[organizationSchema(lang, t), websiteSchema(lang, t)]} />
        <noscript><style>{`[data-reveal]{opacity:1!important;transform:none!important}.page-loader{display:none!important}`}</style></noscript>
        <SmoothScroll />
        <Providers lang={lang} t={t} index={index}>
          <a className="skip" href="#main">{t.ui.skip}</a>
          <Header lang={lang} t={t} categories={categories} />
          <main id="main">{children}</main>
          <Footer lang={lang} t={t} categories={categories} />
        </Providers>
        <Analytics />
        <AnalyticsEvents />
      </body>
    </html>
  );
}
