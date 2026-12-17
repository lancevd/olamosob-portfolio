import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { projectSchema } from "@/schemas/project";

import { requireAdmin } from "@/lib/auth/guard";

export async function listAdminProjects() {
  await requireAdmin();
  await connectDB();
  const rows = await ProjectModel.find().sort({ order: 1, slug: 1 }).lean();
  return rows.map((row) => ({ ...projectSchema.parse(row), id: row._id.toString() }));
}
