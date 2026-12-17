import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { ownerProjects as developmentProjects } from "./owner-projects";

export { developmentProjects };

export async function seedDevelopment() {
  const allowed = ["portfolio_dev", "portfolio_test"];
  const uri = process.env.MONGODB_URI;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production" ||
      !uri || !allowed.includes(new URL(uri).pathname.slice(1))) {
    throw new Error("Seed requires a non-production portfolio_dev or portfolio_test database");
  }
  const db = await connectDB();
  if (!allowed.includes(db.connection.name)) throw new Error("Unexpected seed target");
  await ProjectModel.init();
  let inserted = 0;
  for (const project of developmentProjects()) {
    const now = new Date();
    const result = await ProjectModel.updateOne(
      { slug: project.slug },
      { $setOnInsert: { ...project, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false, runValidators: true },
    );
    inserted += result.upsertedCount;
  }
  return inserted;
}
