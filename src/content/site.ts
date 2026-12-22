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
    headline: "I design interfaces and build the systems behind them",
    subhead: "I’m a full-stack developer. I work with clients to understand what’s slowing them down and build software around how their teams and customers actually work.",
  },
  availability: { status: "available", label: "Open to remote and hybrid roles" },
  stackLine: ["TypeScript", "React", "Next.js", "Node.js", "Express.js", "MongoDB", "PostgreSQL", "Tailwind CSS", "Docker", "Vercel", "GitHub Actions", "CI/CD"],
  aboutShort: "I’m Olamide, a software engineer. I can help you turn a business problem into a working product, from the first conversation through design, development and launch.",
  testimonials: [],
} satisfies Site);

export const brand = site.name;
