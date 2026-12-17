import { connection } from "next/server";
import { denied, privateHeaders } from "@/lib/auth/access";
import { hasSession } from "@/lib/auth/guard";
import { filters } from "@/lib/messages/query";
import { listMessages } from "@/lib/messages/read";

export async function GET(request: Request) {
  await connection();
  if (!await hasSession()) return denied();
  const params = new URL(request.url).searchParams;
  const query = filters.safeParse(Object.fromEntries(params));
  if (!query.success || new Set(params.keys()).size !== params.size) {
    return Response.json({ error: "Invalid inbox filters." }, { status: 400, headers: privateHeaders });
  }
  try {
    const result = await listMessages(query.data);
    return result ? Response.json(result, { headers: privateHeaders }) : denied();
  } catch {
    return Response.json({ error: "Inbox unavailable." }, { status: 503, headers: privateHeaders });
  }
}
