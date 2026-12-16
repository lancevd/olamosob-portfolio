import "server-only";
import { connectDB } from "@/lib/db";
import { ProjectModel } from "@/models/project";
import { projectInputSchema, type RichText } from "@/schemas/project";

const briefs = [
  {
    title: "Nimmart",
    tagline: "A multi-vendor marketplace for ready-made and custom orders.",
    stack: ["Next.js", "Node.js", "Express.js", "PostgreSQL", "Prisma", "Docker"],
    live: "https://nimmart.com/",
  },
  {
    title: "Eval Hive",
    tagline: "An assessment platform for educators and training organizations.",
    stack: ["Next.js", "Node.js", "Express.js", "PostgreSQL", "Prisma"],
    live: "https://evalhive.ng/",
  },
  {
    title: "TenurePage",
    tagline: "A no-code academic website builder for researchers and educators.",
    stack: ["Next.js", "PostgreSQL", "Prisma"],
    live: "https://www.tenurepage.com/",
  },
  {
    title: "KingDrumz Empire",
    tagline: "An Afrobeats platform for live events, tours and multimedia.",
    stack: ["Next.js", "MongoDB", "Mongoose"],
    live: "https://www.kingdrumz.com/",
  },
];

const todo: RichText = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "TODO: write this section" }] }],
};

export function developmentProjects() {
  const publishedAt = new Date();
  return briefs.map(({ title, tagline, stack, live }, order) => projectInputSchema.parse({
    title, tagline: "[Placeholder] " + tagline, stack, links: { live },
    status: "published", featured: true, order, year: null,
    role: "Full-stack developer", ownership: "Solo",
    cover: {
      key: "placeholder", url: "/icon.svg", alt: "Placeholder cover for " + title,
      width: 40, height: 40,
      blurDataURL: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    },
    gallery: [], metrics: [], seo: {},
    sections: {
      problem: todo, audience: todo, architecture: todo,
      decisions: todo, challenges: todo, results: todo,
    },
    publishedAt,
  }));
}

export async function seedDevelopment() {
  const allowed = ["portfolio_dev", "portfolio_test"];
  const uri = process.env.MONGODB_URI;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production" ||
      !uri || !allowed.includes(new URL(uri).pathname.slice(1))) {
    throw new Error("Seed requires a non-production portfolio_dev or portfolio_test database");
  }
  const db = await connectDB();
  if (!allowed.includes(db.connection.name)) throw new Error("Unexpected seed target");
  await ProjectModel.init();
  let inserted = 0;
  for (const project of developmentProjects()) {
    const now = new Date();
    const result = await ProjectModel.updateOne(
      { slug: project.slug },
      { $setOnInsert: { ...project, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false, runValidators: true },
    );
    inserted += result.upsertedCount;
  }
  return inserted;
}
