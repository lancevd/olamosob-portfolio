import { guardMutation } from "@/lib/auth/guard";
import { privateHeaders } from "@/lib/auth/access";
import { takeAttempt } from "@/lib/rate-limit";
import { presign } from "@/lib/storage/r2";
import { uploadSchema } from "@/schemas/upload";

export async function POST(request: Request) {
  const denial = await guardMutation(request);
  if (denial) return denial;
  const input = uploadSchema.safeParse(await request.json().catch(() => null));
  const reply = (body: object, status = 200) => Response.json(body, { status, headers: privateHeaders });
  if (!input.success) return reply({ error: "Select a PNG, JPEG, WebP or AVIF up to 5 MB." }, 400);
  if (process.env.ENABLE_STORAGE !== "true") return reply({ error: "R2 is not configured." }, 503);
  try {
    if (await takeAttempt("uploads:admin", 3600000, 60)) return reply({ error: "Hourly upload limit reached." }, 429);
    return reply(await presign(input.data));
  } catch {
    return reply({ error: "Could not prepare upload." }, 503);
  }
}
