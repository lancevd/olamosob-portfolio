import "server-only";
import { Schema, model, models, type Model } from "mongoose";
import { contactMessageSchema, type ContactMessage } from "@/schemas/contact";

const schema = new Schema<ContactMessage>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  status: { type: String, enum: ["new", "read", "archived"], default: "new" },
  ipHash: { type: String, required: true },
  userAgent: { type: String, default: "" },
  emailNotified: { type: Boolean, default: false },
  emailError: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

schema.index({ status: 1, createdAt: -1 });
schema.pre("validate", function () {
  if (!contactMessageSchema.safeParse(this.toObject()).success) {
    this.invalidate("message", "Invalid contact record");
  }
});

export const ContactMessageModel: Model<ContactMessage> =
  models.ContactMessage ?? model<ContactMessage>("ContactMessage", schema);
