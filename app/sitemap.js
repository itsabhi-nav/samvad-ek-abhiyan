import { LANGS } from "@/lib/content";
import { getStories, getInitiatives, getPeople, getIssues } from "@/lib/store";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const siteUrl = getSiteUrl();
  const abs = (path) => new URL(path, siteUrl).toString();

  const [stories, initiatives, people, issues] = await Promise.all([
    getStories(),
    getInitiatives(),
    getPeople(),
    getIssues("en"),
  ]);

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

    // Only dates we actually know are emitted. Fabricated lastmod dates are avoided.
    ...stories.map((s) => ({
      path: `/stories/${s.slug}`,
      priority: 0.8,
      changeFrequency: "monthly",
      lastModified: s.date,
      images: [s.image],
    })),
    ...initiatives.map((x) => ({
      path: `/initiatives/${x.slug}`,
      priority: 0.7,
      changeFrequency: "monthly",
      images: [x.image],
    })),
    ...people.map((p) => ({
      path: `/about/${p.slug}`,
      priority: 0.6,
      changeFrequency: "yearly",
      images: [p.photo],
    })),
    ...issues.map((i) => ({
      path: `/magazine/${i.id}`,
      priority: 0.6,
      changeFrequency: "yearly",
      images: [i.cover],
    })),
  ];

  return LANGS.flatMap((lang) =>
    entries.map((entry) => {
      const item = {
        url: abs(`/${lang}${entry.path}`),
        changeFrequency: entry.changeFrequency,
        priority: entry.priority,
        alternates: {
          languages: {
            hi: abs(`/hi${entry.path}`),
            en: abs(`/en${entry.path}`),
            "x-default": abs(`/en${entry.path}`),
          },
        },
      };
      if (entry.lastModified) item.lastModified = new Date(entry.lastModified);
      if (entry.images?.length) item.images = entry.images.map(abs);
      return item;
    }),
  );
}
