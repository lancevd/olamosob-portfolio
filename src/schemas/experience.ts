import { z } from "zod";

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Choose a month and year.");
const entry = z.object({
  organization: z.string().trim().min(1, "Enter an organization.").max(140),
  role: z.string().trim().min(1, "Enter a role.").max(140),
  start: month,
  end: month.nullable(),
}).strict().refine(row => !row.end || row.end >= row.start, "End date must be on or after the start date.");

export const experienceSchema = z.object({
  version: z.number().int().nonnegative(),
  entries: z.array(entry).max(100),
}).strict();
export type Experience = z.infer<typeof experienceSchema>;
export type Position = Experience["entries"][number];
