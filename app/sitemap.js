import { content, LANGS } from "@/lib/content";
import { initiatives } from "@/lib/initiatives";
import { people } from "@/lib/people";
import { stories } from "@/lib/stories";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap() {
  const siteUrl = getSiteUrl();

  const entries = [
    { path: "", priority: 1.0, changeFrequency: "weekly" },
    { path: "/stories", priority: 0.9, changeFrequency: "daily" },
    { path: "/magazine", priority: 0.8, changeFrequency: "monthly" },
    { path: "/initiatives", priority: 0.8, changeFrequency: "monthly" },
    { path: "/pathshaala", priority: 0.7, changeFrequency: "monthly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/advertise", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
    { path: "/credits", priority: 0.3, changeFrequency: "yearly" },

    ...stories.map((s) => ({
      path: `/stories/${s.slug}`,
      priority: 0.8,
      changeFrequency: "monthly",
      lastModified: s.date,
    })),
    ...initiatives.map((x) => ({
      path: `/initiatives/${x.slug}`,
      priority: 0.7,
      changeFrequency: "monthly",
      lastModified: x.year ? `${x.year}-01-01` : undefined,
    })),
    ...people.map((p) => ({
      path: `/about/${p.slug}`,
      priority: 0.6,
      changeFrequency: "yearly",
    })),
    ...content.en.issues.map((i) => ({
      path: `/magazine/${i.id}`,
      priority: 0.6,
      changeFrequency: "yearly",
      lastModified: i.year ? `${i.year}-01-01` : undefined,
    })),
  ];

  return LANGS.flatMap((lang) =>
    entries.map((entry) => ({
      url: new URL(`/${lang}${entry.path}`, siteUrl).toString(),
      lastModified: entry.lastModified ? new Date(entry.lastModified) : new Date(),
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates: {
        languages: {
          hi: new URL(`/hi${entry.path}`, siteUrl).toString(),
          en: new URL(`/en${entry.path}`, siteUrl).toString(),
          "x-default": new URL(`/en${entry.path}`, siteUrl).toString(),
        },
      },
    })),
  );
}
