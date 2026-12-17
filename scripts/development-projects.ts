import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { projectInputSchema, type RichText } from "@/schemas/project";

import { briefs } from "./briefs";
import { slugify } from "@/schemas/project";

function paragraph(text: string): RichText {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

export function developmentProjects() {
  const publishedAt = new Date();
  return briefs.map((brief, order) => {
    const { title, tagline, stack, live, metrics } = brief;
    const slug = slugify(title);
    return projectInputSchema.parse({
      title, tagline, stack, links: { live },
      status: "published", featured: true, order, year: null,
      role: "Full-stack developer", ownership: "Solo",
      cover: {
        key: "concept/" + slug, url: "/art/" + slug + ".svg",
        alt: title + " concept illustration", width: 960, height: 600,
        blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      },
      gallery: [], metrics, seo: {},
      sections: {
        problem: paragraph(brief.problem), audience: paragraph(brief.audience),
        architecture: paragraph(brief.architecture), decisions: paragraph(brief.decisions),
        challenges: paragraph(brief.challenges), results: paragraph(brief.results),
      },
      publishedAt,
    });
  });
}

export async function seedDevelopment() {
  const allowed = ["portfolio_dev", "portfolio_test"];
  const uri = process.env.MONGODB_URI;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production" ||
      !uri || !allowed.includes(new URL(uri).pathname.slice(1))) {
    throw new Error("Seed requires a non-production portfolio_dev or portfolio_test database");
  }
  const db = await connectDB();
  if (!allowed.includes(db.connection.name)) throw new Error("Unexpected seed target");
  await ProjectModel.init();
  let inserted = 0;
  for (const project of developmentProjects()) {
    const now = new Date();
    const result = await ProjectModel.updateOne(
      { slug: project.slug },
      { $setOnInsert: { ...project, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false, runValidators: true },
    );
    inserted += result.upsertedCount;
  }
  return inserted;
}
