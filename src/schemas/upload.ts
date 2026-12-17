import { z } from "zod";

export const imageTypes = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif",
} as const;
export const maxBytes = 5 * 1024 * 1024;
export const uploadSchema = z.object({
  filename: z.string().trim().min(1).max(255).regex(/^[^/\\\x00-\x1f]+$/),
  contentType: z.enum(Object.keys(imageTypes) as (keyof typeof imageTypes)[]),
  size: z.int().positive().max(maxBytes),
}).strict();
export type Upload = z.infer<typeof uploadSchema>;
