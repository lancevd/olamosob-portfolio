import "server-only";
import { listPublishedProjects, getPublishedProject } from "./public";

// Keep failures distinct from a successful empty query and out of the page payload.
export async function catalog(featured = false) {
  if (!process.env.MONGODB_URI) return null;
  try {
    return await listPublishedProjects(featured);
  } catch {
    return null;
  }
}

export async function caseStudy(slug: string) {
  if (!process.env.MONGODB_URI) return undefined;
  try {
    return await getPublishedProject(slug);
  } catch {
    return undefined;
  }
}
