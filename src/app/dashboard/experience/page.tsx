import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { readExperience } from "@/lib/experience";
import { ContactMessageModel } from "@/models/contact-message";
import { Sidebar } from "../sidebar";
import { ExperienceEditor } from "./editor";

export default async function ExperiencePage() {
  await connection();
  await requireAdmin();
  const history = await readExperience();
  const unread = await ContactMessageModel.countDocuments({ status: "new" });
  return <div className="desk-home">
    <Sidebar current="Experience" unread={unread} />
    <div className="desk-body" id="content" tabIndex={-1}>
      <p className="desk-path">Portfolio <span>/</span> Experience</p>
      <h1>Experience</h1>
      <ExperienceEditor initial={history} />
    </div>
  </div>;
}
