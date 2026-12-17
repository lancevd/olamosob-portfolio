import { z } from "zod";
import { contactMessageSchema, contactSchema } from "@/schemas/contact";

export const messageId = z.string().regex(/^[a-f0-9]{24}$/);
export const messageStatus = contactMessageSchema.shape.status;
export type Status = z.infer<typeof messageStatus>;
export const filters = z.object({
  status: messageStatus.optional(),
  q: z.string().trim().max(120).optional(),
  page: z.string().regex(/^[1-9]\d{0,5}$/).optional(),
}).strict();
export type Filters = z.infer<typeof filters>;

export function inboxUrl(query: Filters, id?: string) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.page && query.page !== "1") params.set("page", query.page);
  return "/dashboard/messages" + (id ? "/" + id : "") + (params.size ? "?" + params : "");
}

export function replyUrl(address: string) {
  if (/[\r\n]/.test(address)) return null;
  const email = contactSchema.shape.email.safeParse(address);
  if (!email.success) return null;
  const [local, domain] = email.data.split("@");
  return "mailto:" + encodeURIComponent(local) + "@" + domain +
    "?subject=" + encodeURIComponent("Re: Your portfolio inquiry");
}
