import "server-only";
import { connectDB } from "@/lib/db";
import { RateLimitModel } from "@/models/rate-limit";

let indexes: Promise<void> | undefined;
async function ensureIndexes() {
  indexes ??= RateLimitModel.createIndexes()
    .catch((error) => {
      indexes = undefined;
      throw error;
    });
  await indexes;
}

export async function takeAttempt(key: string, windowMs: number, limit = 5) {
  await connectDB();
  await ensureIndexes();
  const now = new Date();
  const expired = { $lte: [{ $ifNull: ["$expiresAt", now] }, now] };
  // Reset in the same write, even when MongoDB's TTL monitor hasn't deleted the old row.
  const row = await RateLimitModel.findOneAndUpdate(
    { key },
    [{ $set: {
      expiresAt: { $cond: [expired, new Date(now.getTime() + windowMs), "$expiresAt"] },
      count: { $cond: [expired, 1, { $min: [limit + 1, { $add: ["$count", 1] }] }] },
    } }],
    { upsert: true, returnDocument: "after", updatePipeline: true, setDefaultsOnInsert: false },
  ).lean();
  if (!row) throw new Error("Rate limit unavailable");
  return row.count <= limit ? 0 : Math.max(1, Math.ceil((row.expiresAt.getTime() - now.getTime()) / 1000));
}
