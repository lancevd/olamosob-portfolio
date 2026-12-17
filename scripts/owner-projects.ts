import { projectInputSchema, type RichText } from "@/schemas/project";

import { briefs } from "./briefs";
import { slugify } from "@/schemas/project";

function paragraph(text: string): RichText {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

export function ownerProjects() {

  return briefs.map((brief, order) => {
    const { title, tagline, stack, live, metrics } = brief;
    const slug = slugify(title);
    return projectInputSchema.parse({
      title, tagline, stack, links: brief.application ? { live, application: brief.application } : { live },
      status: "published", featured: true, order, year: null,
      role: "Full-stack developer", ownership: "Solo",
      cover: {
        key: "concept/" + slug, url: "/art/" + slug + ".svg",
        alt: title + " concept illustration", width: 960, height: 600,
      },
      gallery: [], metrics, seo: {},
      sections: {
        problem: paragraph(brief.problem), audience: paragraph(brief.audience),
        architecture: paragraph(brief.architecture), decisions: paragraph(brief.decisions),
        challenges: paragraph(brief.challenges), results: paragraph(brief.results),
      },
    });
  });
}
