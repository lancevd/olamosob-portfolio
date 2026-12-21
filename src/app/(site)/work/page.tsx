import { pageMeta } from "@/lib/seo";
import { Suspense } from "react";
import { ProjectSkeleton } from "@/components/site/loading";
import { Closing, Projects } from "@/components/site/projects";
import { catalog } from "@/lib/projects/catalog";


async function WorkGrid() {
  return <Projects projects={await catalog()} listing />;
}

export const metadata = pageMeta("/work", "Work", "Explore my software projects, from healthcare staffing and education to commerce and entertainment.");

export default function Work() {
  return <main id="main" tabIndex={-1} className="wrap inner">
    <h1>Work<span>.</span></h1>
    <h2 className="sr-only">Projects</h2>
    <Suspense fallback={<ProjectSkeleton />}><WorkGrid /></Suspense>
    <Closing />
  </main>;
}
