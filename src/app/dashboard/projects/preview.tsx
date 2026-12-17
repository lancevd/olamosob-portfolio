"use server";

import { requireAdmin } from "@/lib/auth/guard";
import { editableSchema } from "@/schemas/project";
import { renderSections } from "@/components/site/case-study";

export async function preview(input: unknown) {
  await requireAdmin();
  const project = editableSchema.safeParse(input);
  if (!project.success) return null;
  return renderSections(project.data);
}
