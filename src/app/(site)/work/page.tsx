import { Suspense } from "react";
import { ProjectSkeleton } from "@/components/site/loading";
import { Closing, Projects } from "@/components/site/projects";
import { catalog } from "@/lib/projects/catalog";

export const metadata = { title: "Work | Olamide Winner Mosobalaje" };

async function WorkGrid() {
  return <Projects projects={await catalog()} filter />;
}

export default function Work() {
  return <main id="main" tabIndex={-1} className="wrap inner">
    <h1>Work<span>.</span></h1>
    <Suspense fallback={<ProjectSkeleton />}><WorkGrid /></Suspense>
    <Closing />
  </main>;
}
