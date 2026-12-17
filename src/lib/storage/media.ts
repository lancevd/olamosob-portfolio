import "server-only";
import type { Editable, Media, RichText } from "@/schemas/project";
import { ProjectModel } from "@/models/project";
import { deleteOwned, verifyObject } from "./r2";

function assets(project?: Editable) {
  return project ? [project.cover, project.architectureDiagram, ...project.gallery]
    .filter((media): media is Media => !!media) : [];
}

export async function verifyMedia(project: Editable, previous?: Editable) {
  const files = assets(project);
  const before = assets(previous);
  function checkInline(node: RichText["content"][number]) {
    if (node.type === "image" && !files.some(file => file.url === node.attrs?.src && file.url.startsWith("https://"))) {
      throw new Error("Use an uploaded image");
    }
    node.content?.forEach(checkInline);
  }
  for (const doc of Object.values(project.sections)) doc.content.forEach(checkInline);
  for (const file of files) {
    if (before.some(old => old.key === file.key && old.url === file.url &&
        old.width === file.width && old.height === file.height)) continue;
    if (file.url.startsWith("/art/") && file.key === "concept/" + file.url.slice(5,-4)) continue;
    await verifyObject(file);
  }
}

export async function cleanup(previous: Editable, next?: Editable) {
  for (const file of assets(previous)) {
    if (!file.key.startsWith("projects/") || assets(next).some(item => item.key === file.key)) continue;
    try {
      const used = await ProjectModel.exists({ $or: [
        { "cover.key": file.key }, { "gallery.key": file.key }, { "architectureDiagram.key": file.key },
      ] });
      if (!used) await deleteOwned(file);
    } catch { console.warn("Project media cleanup deferred"); }
  }
}
