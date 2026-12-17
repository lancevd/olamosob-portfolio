import { connection } from "next/server";
import { downloadResume } from "@/lib/storage/resume";

export async function GET() {
  await connection();
  const headers = { "Cache-Control": "no-store" };
  try {
    return await downloadResume() ?? new Response(null, { status: 404, headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
