import "server-only";
import { Schema, model, models, type Model } from "mongoose";
import { rateLimitSchema, type RateLimit } from "@/schemas/contact";

const schema = new Schema<RateLimit>({
  key: { type: String, required: true, unique: true, trim: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

schema.pre("validate", function () {
  if (!rateLimitSchema.safeParse(this.toObject()).success) {
    this.invalidate("count", "Invalid rate limit record");
  }
});

export const RateLimitModel: Model<RateLimit> =
  models.RateLimit ?? model<RateLimit>("RateLimit", schema);
