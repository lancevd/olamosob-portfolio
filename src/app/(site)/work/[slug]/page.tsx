import { pageMeta } from "@/lib/seo";
import { CaseStudy } from "@/components/site/case-study";
import { notFound } from "next/navigation";
import { catalog, caseStudy } from "@/lib/projects/catalog";

// Resolve publication status before sending the detail page shell so missing
// or withdrawn slugs can return an HTTP 404. Published studies stay prerendered.
export const instant = false;

export async function generateStaticParams() {
  const projects = await catalog();
  // Cache Components requires a validation parameter even with an empty database.
  return projects?.length ? projects.map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = await caseStudy(slug);
  if (!project) return { robots: { index: false, follow: false } };
  return pageMeta("/work/" + slug, project.title, project.tagline);
}

export default async function Study({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  if (slug === "__placeholder__") notFound();
  const project = await caseStudy(slug);
  if (project === null) notFound();
  if (!project) return <main className="wrap inner" id="main" tabIndex={-1}>
    <h1>Work unavailable<span>.</span></h1><p>Please try again later.</p>
  </main>;
  const projects = await catalog();
  const next = projects && projects.length > 1
    ? projects[(projects.findIndex((item) => item.slug === slug) + 1) % projects.length] : null;
  return <main id="main" tabIndex={-1}><CaseStudy project={project} next={next} /></main>;
}
