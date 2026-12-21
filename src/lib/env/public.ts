import { z } from "zod";

export const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.httpUrl().refine(value => new URL(value).origin === value, "Use an origin without a trailing slash").optional(),
  NEXT_PUBLIC_GA_ID: z.string().regex(/^G-[A-Z0-9]+$/).optional(),
});

export function readPublicEnv() {
  return publicSchema.parse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
    NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID || undefined,
  });
}
