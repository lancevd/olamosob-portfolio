import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { projectSchema } from "@/schemas/project";

// Phase 6 will supply a server session check. Never accept authorization from a request body.
export async function listAdminProjects(requireAdmin: () => Promise<void>) {
  await requireAdmin();
  await connectDB();
  const rows = await ProjectModel.find().sort({ order: 1, slug: 1 }).lean();
  return rows.map((row) => ({ ...projectSchema.parse(row), id: row._id.toString() }));
}
