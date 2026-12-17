import { z } from "zod";

const text = z.string().trim().min(1);
const url = z.httpUrl().refine((value) => {
  if (!URL.canParse(value)) return false;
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

// TODO: Supply verified links, email, PDF and testimonials.
export const site = siteSchema.parse({
  name: "Olamide Winner Mosobalaje",
  title: "Full-stack Developer",
  location: "Nigeria",
  socials: {},
  hero: {
    headline: "Full-stack Developer",
    subhead: "I design interfaces and build the systems behind them, from learning platforms to marketplaces.",
  },
  availability: { status: "available", label: "Open to full-time roles", detail: "TODO" },
  stackLine: ["TypeScript", "React", "Next.js", "Node.js", "Express", "MongoDB", "PostgreSQL", "Tailwind CSS", "Docker", "Vercel", "Google Analytics", "GitHub Actions", "CI/CD"],
  aboutShort: "I’m Olamide, a software engineer with a focus on frontend design and user experience. I build products from the first interface sketch through to the database and deployment.",
  testimonials: [],
} satisfies Site);

export const brand = site.name === "TODO" ? "Portfolio" : site.name;
