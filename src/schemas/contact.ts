import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().pipe(z.email()),
  message: z.string().trim().min(1).max(10000),
});

export const contactMessageSchema = contactSchema.extend({
  status: z.enum(["new", "read", "archived"]),
  ipHash: z.string().regex(/^[a-f0-9]{64}$/),
  userAgent: z.string(),
  emailNotified: z.boolean(),
  emailError: z.string().optional(),
});

export const rateLimitSchema = z.object({
  key: z.string().trim().min(1),
  count: z.int().nonnegative(),
  expiresAt: z.date(),
});

export type ContactMessage = z.infer<typeof contactMessageSchema>;
export type RateLimit = z.infer<typeof rateLimitSchema>;
