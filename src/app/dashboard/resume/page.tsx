import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { currentResume } from "@/lib/storage/resume";
import { connectDB } from "@/lib/db";
import { ContactMessageModel } from "@/models/contact-message";
import { Sidebar } from "../sidebar";
import { ResumeManager } from "./resume-manager";

export default async function ResumePage() {
  await connection();
  await requireAdmin();
  await connectDB();
  const [unread, info] = await Promise.all([
    ContactMessageModel.countDocuments({ status: "new" }), currentResume().catch(() => undefined),
  ]);
  return <div className="desk-home">
    <Sidebar current="Résumé" unread={unread} />
    <div className="desk-body" id="content" tabIndex={-1}>
      <p className="desk-path">Portfolio <span>/</span> Résumé</p>
      <h1>Résumé</h1>
      {process.env.ENABLE_STORAGE !== "true" ? <p>Enable Cloudflare R2 to manage your PDF.</p> :
        info === undefined ? <p role="alert">Unable to read the current PDF. Check storage and reload.</p> :
        <ResumeManager info={info}/>}
    </div>
  </div>;
}
