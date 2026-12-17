import { listAdminProjects } from "@/lib/projects/admin";
import { ProjectList } from "./list";
import { Frame } from "./frame";

export default async function Projects({ searchParams }: PageProps<"/dashboard/projects">) {
  const rows = await listAdminProjects();
  return <Frame><ProjectList initial={rows} deleted={(await searchParams).deleted === '1'} /></Frame>;
}
