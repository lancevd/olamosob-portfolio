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
    detail: text.optional(),
  }),
  stackLine: z.array(text),
  aboutShort: text,
  testimonials: z.array(z.object({ quote: text, name: text, role: text, company: text })),
});

export type Site = z.infer<typeof siteSchema>;

// Testimonials appear only after the owner supplies them.
export const site = siteSchema.parse({
  name: "Olamide Winner Mosobalaje",
  title: "Full-stack Developer",
  location: "Nigeria",
  email: "olamosob@gmail.com",
  socials: { github: "https://github.com/lancevd", linkedin: "https://www.linkedin.com/in/winner-mosob/" },
  hero: {
    headline: "Full-stack Developer",
    subhead: "I design interfaces and build the systems behind them, from learning platforms to marketplaces.",
  },
  availability: { status: "available", label: "Open to full-time roles" },
  stackLine: ["TypeScript", "React", "Next.js", "Node.js", "Express", "MongoDB", "PostgreSQL", "Tailwind CSS", "Docker", "Vercel", "Google Analytics", "GitHub Actions", "CI/CD"],
  aboutShort: "I’m Olamide, a software engineer with a focus on frontend design and user experience. I build products from the first interface sketch through to the database and deployment.",
  testimonials: [],
} satisfies Site);

export const brand = site.name;
