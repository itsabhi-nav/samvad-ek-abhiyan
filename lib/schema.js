import { site } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";

const ORG_ID = "/#organization";
const SITE_ID = "/#website";

const KNOWS_ABOUT = {
  hi: ["संसदीय लोकतंत्र", "संविधान", "पंचायती राज", "ग्राम सभा", "सार्वजनिक नीति", "ग्रामीण भारत", "महिला सशक्तिकरण"],
  en: ["Parliamentary democracy", "Constitution", "Panchayati Raj", "Gram Sabha", "Public policy", "Rural India", "Women's empowerment"],
};

export function organizationSchema(lang, t) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    "@id": absoluteUrl(ORG_ID),
    name: t.meta.title,
    alternateName: lang === "hi" ? "Samvad – Ek Abhiyaan" : "संवाद – एक अभियान",
    url: absoluteUrl(`/${lang}`),
    logo: { "@type": "ImageObject", url: absoluteUrl("/images/logo.png") },
    image: absoluteUrl("/images/og-samvad-gate-v2.jpg"),
    description: t.meta.description,
    email: site.email,
    telephone: site.phoneRaw ? `+${site.phoneRaw}` : undefined,
    foundingDate: "2014",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.en.slice(0, 2).join(", "),
      addressLocality: "Bilaspur",
      addressRegion: "Chhattisgarh",
      postalCode: "495006",
      addressCountry: "IN",
    },
    sameAs: [site.social.twitter, site.social.instagram, site.social.facebook].filter(Boolean),
    knowsAbout: KNOWS_ABOUT[lang] || KNOWS_ABOUT.en,
  };
}

export function websiteSchema(lang, t) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": absoluteUrl(SITE_ID),
    url: absoluteUrl(`/${lang}`),
    name: t.meta.title,
    description: t.meta.description,
    inLanguage: lang,
    publisher: { "@id": absoluteUrl(ORG_ID) },
  };
}

export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function articleSchema({ lang, story, author, categoryName }) {
  const authorNode =
    author && author.id !== "team"
      ? {
          "@type": "Person",
          name: author.name,
          jobTitle: author.role || undefined,
          image: author.photo ? absoluteUrl(author.photo) : undefined,
        }
      : { "@id": absoluteUrl(ORG_ID) };

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/${lang}/stories/${story.slug}`) },
    headline: story.title[lang],
    description: story.excerpt[lang],
    image: [absoluteUrl(story.image)],
    datePublished: story.date,
    dateModified: story.date,
    inLanguage: lang,
    articleSection: categoryName,
    author: authorNode,
    publisher: { "@id": absoluteUrl(ORG_ID) },
    isAccessibleForFree: true,
  };
}

export function personSchema({ lang, person }) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name[lang],
    jobTitle: person.role[lang],
    description: person.short[lang],
    image: absoluteUrl(person.photo),
    url: absoluteUrl(`/${lang}/about/${person.slug}`),
    worksFor: { "@id": absoluteUrl(ORG_ID) },
    knowsAbout: KNOWS_ABOUT[lang] || KNOWS_ABOUT.en,
  };
}

export function creativeWorkSchema({ lang, initiative, categoryName }) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: initiative.title[lang],
    description: initiative.excerpt[lang],
    image: absoluteUrl(initiative.image),
    url: absoluteUrl(`/${lang}/initiatives/${initiative.slug}`),
    inLanguage: lang,
    genre: categoryName,
    dateCreated: initiative.year ? String(initiative.year) : undefined,
    creator: { "@id": absoluteUrl(ORG_ID) },
    publisher: { "@id": absoluteUrl(ORG_ID) },
  };
}

export function issueSchema({ lang, issue }) {
  const pick = (value) => (value && typeof value === "object" ? value[lang] : value);
  return {
    "@context": "https://schema.org",
    "@type": "PublicationIssue",
    name: pick(issue.title),
    description: pick(issue.text),
    image: absoluteUrl(issue.cover),
    url: absoluteUrl(`/${lang}/magazine/${issue.id}`),
    issueNumber: issue.number != null ? String(issue.number) : undefined,
    datePublished: issue.year ? String(issue.year) : undefined,
    inLanguage: lang,
    isPartOf: {
      "@type": "Periodical",
      name: lang === "hi" ? "संवाद – एक अभियान" : "Samvad – Ek Abhiyaan",
      url: absoluteUrl(`/${lang}/magazine`),
      publisher: { "@id": absoluteUrl(ORG_ID) },
    },
  };
}

export function videoObjectSchema({ lang, video }) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title[lang],
    description: video.description[lang],
    thumbnailUrl: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeId}`,
    contentUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
    inLanguage: lang,
    publisher: { "@id": absoluteUrl(ORG_ID) },
  };
}

export function webPageSchema({ lang, name, description, path, type = "WebPage" }) {
  return {
    "@context": "https://schema.org",
    "@type": type,
    name,
    description,
    url: absoluteUrl(`/${lang}${path}`),
    inLanguage: lang,
    isPartOf: { "@id": absoluteUrl(SITE_ID) },
    about: { "@id": absoluteUrl(ORG_ID) },
  };
}

export function collectionPageSchema({ lang, name, description, path, items = [] }) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(`/${lang}${path}`),
    inLanguage: lang,
    isPartOf: { "@id": absoluteUrl(SITE_ID) },
    ...(items.length
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: items.length,
            itemListElement: items.map((item, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: item.name,
              url: absoluteUrl(item.url),
            })),
          },
        }
      : {}),
  };
}
