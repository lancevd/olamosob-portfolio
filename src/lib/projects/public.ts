import "server-only";
import { cacheTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { projectSchema, slugSchema } from "@/schemas/project";

export async function listPublishedProjects(featuredOnly = false) {
  "use cache";
  cacheTag("projects");
  await connectDB();
  const query = ProjectModel.find({ status: "published", ...(featuredOnly && { featured: true }) })
    .sort({ order: 1, slug: 1 });
  if (featuredOnly) query.limit(4);
  return projectSchema.array().parse(await query.lean());
}

export async function getPublishedProject(slug: string) {
  "use cache";
  if (!slugSchema.safeParse(slug).success) return null;
  cacheTag("projects", "project:" + slug);
  await connectDB();
  const row = await ProjectModel.findOne({ status: "published", slug }).lean();
  return row ? projectSchema.parse(row) : null;
}
