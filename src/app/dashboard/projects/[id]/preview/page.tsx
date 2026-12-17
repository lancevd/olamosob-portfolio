import { getAdminProject } from "@/lib/projects/admin";
import { CaseStudy } from "@/components/site/case-study";

export default async function Preview({ params }: PageProps<"/dashboard/projects/[id]/preview">) {
  const project = await getAdminProject((await params).id);
  return <><div className="preview-bar">Private preview <a href={"/dashboard/projects/" + project.id}>Return to editor</a></div>
    <CaseStudy project={project} /></>;
}
