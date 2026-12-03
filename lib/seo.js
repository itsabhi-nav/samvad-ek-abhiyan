import { getContent } from "@/lib/content";
import { envSiteUrl } from "@/lib/env";

export function getSiteUrl() {
  const configuredUrl = new URL(envSiteUrl());
  if (configuredUrl.protocol !== "https:" && configuredUrl.protocol !== "http:") {
    throw new Error("SITE_URL must use HTTP or HTTPS.");
  }
  return new URL(configuredUrl.origin);
}

export function absoluteUrl(path = "/") {
  return new URL(path, getSiteUrl()).toString();
}

// Shared metadata for every public page. Canonical + hreflang + OG + Twitter.
export function pageMetadata({
  lang,
  title,
  description,
  path = "",
  image = "/images/og-samvad-gate-v2.jpg",
  imageAlt,
  type = "website",
  publishedTime,
  modifiedTime,
  authors,
  section,
  noindex = false,
}) {
  const t = getContent(lang);
  const pageTitle = title || t.meta.title;
  const pageDescription = description || t.meta.description;
  const socialImage = { url: image, alt: imageAlt || pageTitle };
  const localizedPath = `/${lang}${path}`;

  const openGraph = {
    title: pageTitle,
    description: pageDescription,
    url: localizedPath,
    siteName: t.meta.title,
    locale: lang === "hi" ? "hi_IN" : "en_IN",
    alternateLocale: [lang === "hi" ? "en_IN" : "hi_IN"],
    type,
    images: [socialImage],
  };
  if (publishedTime) openGraph.publishedTime = publishedTime;
  if (modifiedTime) openGraph.modifiedTime = modifiedTime;
  if (authors) openGraph.authors = authors;
  if (section) openGraph.section = section;

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: {
      canonical: localizedPath,
      languages: {
        hi: `/hi${path}`,
        en: `/en${path}`,
        "x-default": `/en${path}`,
      },
    },
    robots: noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDescription,
      images: [socialImage],
    },
    other: {
      "content-language": lang,
    },
  };
}
