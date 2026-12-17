import { z } from "zod";
import { privateHeaders } from "@/lib/auth/access";
import { guardMutation } from "@/lib/auth/guard";
import { connectDB } from "@/lib/db";
import { ContactMessageModel } from "@/models/contact-message";
import { messageId, messageStatus } from "@/lib/messages/query";

const update = z.object({ status: messageStatus }).strict();
const remove = z.object({}).strict();
type Context = RouteContext<"/api/admin/messages/[id]">;

async function mutate(request: Request, context: Context, deleting: boolean) {
  const denial = await guardMutation(request);
  if (denial) return denial;
  const reply = (data: object, status = 200) => Response.json(data, { status, headers: privateHeaders });
  const id = messageId.safeParse((await context.params).id);
  if (!id.success) return reply({ error: "Invalid message ID." }, 400);
  const body = await request.json().catch(() => null);
  const payload = deleting ? remove.safeParse(body) : update.safeParse(body);
  if (!payload.success) return reply({ error: "Invalid message change." }, 400);
  try {
    await connectDB();
    const row = deleting
      ? await ContactMessageModel.findByIdAndDelete(id.data).select("_id").lean()
      : await ContactMessageModel.findByIdAndUpdate(id.data, { $set: payload.data },
          { returnDocument: "after", runValidators: true }).select("status").lean();
    if (!row) return reply({ error: "Message no longer exists." }, 404);
    return reply(deleting ? { deleted: true } : { status: row.status });
  } catch {
    return reply({ error: "Could not update the inbox. Try again." }, 503);
  }
}

export const PATCH = (request: Request, context: Context) => mutate(request, context, false);
export const DELETE = (request: Request, context: Context) => mutate(request, context, true);
