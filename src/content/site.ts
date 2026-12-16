import { z } from "zod";

const text = z.string().trim().min(1);
const url = z.httpUrl().refine((value) => {
  const parsed = new URL(value);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password;
});

export const siteSchema = z.object({
  name: text,
  title: text,
  location: text,
  domain: url.optional(),
  email: z.email().optional(),
  socials: z.object({ github: url.optional(), linkedin: url.optional() }),
  hero: z.object({ headline: text, subhead: text }),
  availability: z.object({
    status: z.enum(["available", "open", "unavailable"]),
    label: text,
    detail: text,
  }),
  stackLine: z.array(text),
  aboutShort: text,
  testimonials: z.array(z.object({ quote: text, name: text, role: text, company: text })),
  resume: z.object({ file: z.literal("/resume.pdf"), downloadName: text }).optional(),
});

export type Site = z.infer<typeof siteSchema>;

// TODO: Replace the preview copy and supply verified links, PDF and testimonials.
export const site = siteSchema.parse({
  name: "TODO",
  title: "TODO",
  location: "TODO",
  socials: {},
  hero: {
    headline: "Full-stack Developer",
    subhead: "I build web applications from the first interaction to the last database query.",
  },
  availability: { status: "available", label: "Open to full-time roles", detail: "TODO" },
  stackLine: [],
  aboutShort: "TODO",
  testimonials: [],
} satisfies Site);

export const brand = site.name === "TODO" ? "Portfolio" : site.name;
