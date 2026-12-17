import { getAdminProject } from "@/lib/projects/admin";
import { Editor } from "../editor";
import { Frame } from "../frame";

export default async function Edit({ params }: PageProps<"/dashboard/projects/[id]">) {
  const project = await getAdminProject((await params).id);
  return <Frame><Editor initial={project} storage={process.env.ENABLE_STORAGE === "true"} /></Frame>;
}
