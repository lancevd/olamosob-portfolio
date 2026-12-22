import "server-only";
import { cacheTag } from "next/cache";
import { connectDB } from "@/lib/db";
import { experienceSchema, type Experience } from "@/schemas/experience";

async function collection() {
  const db = await connectDB();
  return db.connection.db!.collection<Experience & { _id: string }>("experience");
}

export async function readExperience() {
  const row = await (await collection()).findOne({ _id: "career" }, { projection: { _id: 0 } });
  return experienceSchema.parse(row ?? { version: 0, entries: [] });
}

export async function publishedExperience() {
  "use cache";
  cacheTag("experience");
  return (await readExperience()).entries;
}

export async function saveExperience({ version, entries }: Experience) {
  try {
    const result = await (await collection()).updateOne(
      { _id: "career", version }, { $set: { entries }, $inc: { version: 1 } },
      { upsert: version === 0 },
    );
    return Boolean(result.modifiedCount || result.upsertedCount);
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}
