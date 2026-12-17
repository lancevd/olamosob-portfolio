import "server-only";
import { ContactMessageModel } from "@/models/contact-message";
import type { ContactInput } from "@/schemas/contact";
import { takeAttempt } from "@/lib/rate-limit";

let indexes: Promise<void> | undefined;
export async function takeSlot(ipHash: string) {
  const retry = await takeAttempt("contact:" + ipHash, 3600000);
  indexes ??= ContactMessageModel.createIndexes().catch(error => {
    indexes = undefined;
    throw error;
  });
  await indexes;
  return retry;
}

export async function saveToInbox(input: ContactInput, ipHash: string, userAgent: string) {
  await ContactMessageModel.create({
    name: input.name, email: input.email, message: input.message,
    ipHash, userAgent: userAgent.slice(0, 512), status: "new",
  });
}
