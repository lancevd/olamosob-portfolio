import "server-only";
import { connectDB } from "@/lib/db";
import { ContactMessageModel } from "@/models/contact-message";
import { ProjectModel } from "@/models/project";
import { hasSession } from "./guard";

export async function overview() {
  if (!await hasSession()) return null;
  await connectDB();
  const [projects, unread, recent, items] = await Promise.all([
    ProjectModel.countDocuments(),
    ContactMessageModel.countDocuments({ status: "new" }),
    ContactMessageModel.find({ status: { $in: ["new", "read"] } }).sort({ createdAt: -1, _id: -1 }).limit(3)
      .select("name message status").lean(),
    ProjectModel.find().sort({ order: 1, slug: 1 }).limit(6).select("title slug status").lean(),
  ]);
  return { projects, unread, items: items.map(({ title, slug, status }) => ({ title, slug, status })), recent: recent.map(row => ({
    id: String(row._id), name: row.name, status: row.status,
    excerpt: row.message.slice(0, 140) + (row.message.length > 140 ? "…" : ""),
  })) };
}
