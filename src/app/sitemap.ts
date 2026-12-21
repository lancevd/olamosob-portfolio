import type { MetadataRoute } from "next";
import { origin } from "@/lib/seo";
import { listPublishedProjects } from "@/lib/projects/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!origin) return [];
  const projects = process.env.MONGODB_URI ? await listPublishedProjects() : [];
  return ["/", "/work", "/about", "/contact", ...projects.map(p => "/work/" + p.slug)]
    .map(path => ({ url: new URL(path, origin).href }));
}
