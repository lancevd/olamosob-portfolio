import "server-only";
import { connectDB } from "@/lib/db";
import { hasSession } from "@/lib/auth/guard";
import { ContactMessageModel } from "@/models/contact-message";
import { messageId, type Filters, type Status } from "./query";

const pageSize = 20;
type Row = { name: string; email: string; status: Status; message: string; createdAt: Date };

export async function listMessages({ q, status, page }: Filters) {
  if (!await hasSession()) return null;
  await connectDB();
  const pattern = q && new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = {
    status: status ?? { $in: ["new", "read"] as Status[] },
    ...(pattern && { $or: [{ name: pattern }, { email: pattern }, { message: pattern }] }),
  };
  const [unread, total] = await Promise.all([
    ContactMessageModel.countDocuments({ status: "new" }),
    ContactMessageModel.countDocuments(filter),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Number(page ?? 1), pages);
  const rows = await ContactMessageModel.find(filter).select("name email status message createdAt")
    .sort({ createdAt: -1, _id: -1 }).skip((current - 1) * pageSize).limit(pageSize)
    .lean<(Row & { _id: { toString(): string } })[]>();
  return {
    unread, total, pages, page: current,
    messages: rows.map(({ _id, name, email, status, message, createdAt }) => ({
      id: String(_id), name, email, status, createdAt,
      excerpt: message.length > 160 ? message.slice(0, 160) + "…" : message,
    })),
  };
}

export async function messageDetail(id: string) {
  if (!await hasSession()) return null;
  if (!messageId.safeParse(id).success) return { row: null, unread: 0 };
  await connectDB();
  const [row, unread] = await Promise.all([
    ContactMessageModel.findById(id).select("name email status message createdAt -_id").lean<Row | null>(),
    ContactMessageModel.countDocuments({ status: "new" }),
  ]);
  return { row, unread };
}
