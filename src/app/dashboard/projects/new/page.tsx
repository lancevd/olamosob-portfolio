import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { Editor } from "../editor";
import { Frame } from "../frame";

export default async function Create() {
  await connection();
  await requireAdmin();
  return <Frame><Editor storage={process.env.ENABLE_STORAGE === "true"} /></Frame>;
}
