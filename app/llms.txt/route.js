import { getSiteContent } from "@/lib/store";
import { getStories, getInitiatives, getIssues } from "@/lib/store";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

// llms.txt — a plain-language map of the site for AI assistants.
// Optional convention; not a ranking mechanism.
export async function GET() {
  const base = getSiteUrl().origin;
  const t = await getSiteContent("en");
  const stories = await getStories();
  const initiatives = await getInitiatives();
  const issues = await getIssues("en");

  const lines = [
    "# Samvad – Ek Abhiyaan",
    "",
    `> ${t.meta.description}`,
    "",
    "Samvad – Ek Abhiyaan is an independent quarterly magazine and civic platform, published in Hindi and English from Bilaspur, Chhattisgarh, India. It covers the Constitution, Parliament, Panchayati Raj, public policy and rural India.",
    "",
    "## Languages",
    `- Hindi: ${base}/hi`,
    `- English: ${base}/en`,
    "",
    "## Key pages",
    `- [Home](${base}/en): ${t.meta.description}`,
    `- [Stories](${base}/en/stories): ${t.storiesPage?.sub || "Reportage and commentary"}`,
    `- [Magazine](${base}/en/magazine): ${t.magazinePage?.sub || "Issues of the quarterly magazine"}`,
    `- [Initiatives](${base}/en/initiatives): ${t.initiativesPage?.sub || "Civic initiatives"}`,
    `- [Panchayat PathShaala](${base}/en/pathshaala): ${t.pathshaalaPage?.sub || "Video lessons on Panchayati Raj"}`,
    `- [About](${base}/en/about): ${t.about?.sub || "About the publication and team"}`,
    `- [Contact](${base}/en/contact): ${t.contact?.sub || "Contact details"}`,
    "",
    "## Latest stories",
    ...stories.map((s) => `- ${s.title.en} (${s.date}) — ${base}/en/stories/${s.slug}`),
    "",
    "## Initiatives",
    ...initiatives.map((x) => `- ${x.title.en} — ${base}/en/initiatives/${x.slug}`),
    "",
    "## Magazine issues",
    ...issues.map((i) => `- ${i.title} (${i.period}) — ${base}/en/magazine/${i.id}`),
    "",
    "## Contact",
    `- Email: ${t.site.email}`,
    `- Phone: ${t.site.phone}`,
    `- Address: ${t.site.address.en.join(", ")}`,
    "",
    "## Notes",
    "- Editorial content and advertising are kept separate; sponsored content is labelled.",
    "- The magazine is registered with the Registrar of Newspapers for India (RNI).",
    "- This file is an optional convention for AI systems; it does not grant training rights beyond robots.txt.",
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
