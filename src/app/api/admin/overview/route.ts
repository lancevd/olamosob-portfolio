import { connection } from "next/server";
import { denied, privateHeaders } from "@/lib/auth/access";
import { overview } from "@/lib/auth/overview";

export async function GET() {
  await connection();
  const data = await overview();
  if (!data) return denied();
  return Response.json(data, { headers: privateHeaders });
}
