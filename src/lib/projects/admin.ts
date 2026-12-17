import { connection } from "next/server";
import { notFound } from "next/navigation";
import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { editableSchema } from "@/schemas/project";

import { requireAdmin } from "@/lib/auth/guard";

export async function listAdminProjects() {
  await connection();
  await requireAdmin();
  await connectDB();
  const rows = await ProjectModel.find().sort({ order: 1, slug: 1 }).lean();
  return rows.map((row) => ({ ...editableSchema.parse(row), id: row._id.toString(), revision: row.__v ?? 0 }));
}

export async function getAdminProject(id: string) {
  await connection();
  await requireAdmin();
  if (!/^[a-f0-9]{24}$/.test(id)) notFound();
  await connectDB();
  const row = await ProjectModel.findById(id).lean();
  if (!row) notFound();
  return { ...editableSchema.parse(row), id, revision: row.__v ?? 0 };
}
