import { revalidatePath, revalidateTag } from "next/cache";
import { privateHeaders } from "@/lib/auth/access";
import { guardMutation } from "@/lib/auth/guard";
import { saveExperience } from "@/lib/experience";
import { experienceSchema } from "@/schemas/experience";

export async function PUT(request: Request) {
  const denied = await guardMutation(request);
  if (denied) return denied;
  const reply = (status: number, error?: string) => Response.json(error ? { error } : { ok: true }, { status, headers: privateHeaders });
  const input = experienceSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return reply(400, input.error.issues[0].message);
  try {
    if (!await saveExperience(input.data)) return reply(409, "Experience changed in another tab. Reload before editing.");
    revalidateTag("experience", { expire: 0 });
    revalidatePath("/about");
    return reply(200);
  } catch {
    return reply(503, "Could not save experience. Please try again.");
  }
}
