import "server-only";
import { connectDB } from "@/lib/db";
import { ContactMessageModel } from "@/models/contact-message";
import { RateLimitModel } from "@/models/rate-limit";
import type { ContactInput } from "@/schemas/contact";

let indexes: Promise<void[]> | undefined;
async function ensureIndexes() {
  indexes ??= Promise.all([RateLimitModel.createIndexes(), ContactMessageModel.createIndexes()])
    .catch((error) => {
      indexes = undefined;
      throw error;
    });
  await indexes;
}

export async function takeSlot(ipHash: string) {
  await connectDB();
  await ensureIndexes();
  const now = new Date();
  const expired = { $lte: [{ $ifNull: ["$expiresAt", now] }, now] };
  // Reset in the same write, even when MongoDB's TTL monitor hasn't deleted the old row.
  const row = await RateLimitModel.findOneAndUpdate(
    { key: "contact:" + ipHash },
    [{ $set: {
      expiresAt: { $cond: [expired, new Date(now.getTime() + 3600000), "$expiresAt"] },
      count: { $cond: [expired, 1, { $min: [6, { $add: ["$count", 1] }] }] },
    } }],
    { upsert: true, returnDocument: "after", updatePipeline: true, setDefaultsOnInsert: false },
  ).lean();
  if (!row) throw new Error("Rate limit unavailable");
  return row.count <= 5 ? 0 : Math.max(1, Math.ceil((row.expiresAt.getTime() - now.getTime()) / 1000));
}

export async function saveToInbox(input: ContactInput, ipHash: string, userAgent: string) {
  await ContactMessageModel.create({
    name: input.name, email: input.email, message: input.message,
    ipHash, userAgent: userAgent.slice(0, 512), status: "new",
  });
}
