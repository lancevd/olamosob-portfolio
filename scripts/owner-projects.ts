import { projectInputSchema, type RichText } from "@/schemas/project";

import { briefs } from "./briefs";
import { slugify } from "@/schemas/project";

function section(value: string | string[]): RichText {
  const content: RichText["content"] = [];
  for (const line of typeof value === "string" ? [value] : value) {
    const lead = line.match(/^\*\*(.+?)\*\* /);
    if (lead) {
      content.push({ type: "heading", attrs: { level: 3 },
        content: [{ type: "text", text: lead[1].replace(/\.$/, "") }] });
    }
    const parts = line.slice(lead?.[0].length ?? 0).split(/(`[^`]+`)/).filter(Boolean);
    content.push({ type: "paragraph", content: parts.map(part => part.startsWith("`")
      ? { type: "text", text: part.slice(1, -1), marks: [{ type: "code" }] }
      : { type: "text", text: part }) });
  }
  return { type: "doc", content };
}

export function ownerProjects() {

  return briefs.map((brief, order) => {
    const { title, tagline, stack, live, metrics } = brief;
    const slug = slugify(title);
    return projectInputSchema.parse({
      title, tagline, stack, links: brief.application ? { live, application: brief.application } : { live },
      status: "published", featured: slug !== "healthforce24", order, year: null,
      role: "Full-stack developer", ownership: "Solo",
      cover: slug === "healthforce24" ? {
        key: "capture/healthforce24", url: "/covers/healthforce24.webp",
        alt: "Healthforce24 healthcare staffing homepage", width: 1440, height: 900,
      } : {
        key: "concept/" + slug, url: "/art/" + slug + ".svg",
        alt: title + " concept illustration", width: 960, height: 600,
      },
      gallery: [], metrics, seo: {},
      sections: {
        problem: section(brief.problem), audience: section(brief.audience),
        architecture: section(brief.architecture), decisions: section(brief.decisions),
        challenges: section(brief.challenges), results: section(brief.results),
      },
    });
  });
}
