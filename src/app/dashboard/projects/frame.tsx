import { Sidebar } from "../sidebar";
import { requireAdmin } from "@/lib/auth/guard";
import { connectDB } from "@/lib/db";
import { ContactMessageModel } from "@/models/contact-message";

export async function Frame({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  await connectDB();
  const unread = await ContactMessageModel.countDocuments({ status: "new" });
  return <div className="desk-home">
    <Sidebar current="Projects" unread={unread} />
    <div className="desk-body manage" id="content" tabIndex={-1}>{children}</div>
  </div>;
}
