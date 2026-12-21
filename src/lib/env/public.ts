import { z } from "zod";

export const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.httpUrl().refine(value => new URL(value).origin === value, "Use an origin without a trailing slash").optional(),
  NEXT_PUBLIC_GA_ID: z.string().regex(/^G-[A-Z0-9]+$/).optional(),
});

export function readPublicEnv(source: Record<string, string | undefined> = process.env) {
  // Use the stable project domain, never the per-build URL or request headers.
  const domain = source.VERCEL_ENV === "production" && source.VERCEL_PROJECT_PRODUCTION_URL;
  const site = source.NEXT_PUBLIC_SITE_URL?.trim() || (domain ? "https://" + domain : undefined);
  return publicSchema.parse({
    NEXT_PUBLIC_SITE_URL: site?.replace(/\/$/, ""),
    NEXT_PUBLIC_GA_ID: source.NEXT_PUBLIC_GA_ID || undefined,
  });
}
