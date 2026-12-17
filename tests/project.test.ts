import { expect, test, vi } from "vitest";
import { developmentProjects } from "../scripts/development-projects";
import { projectInputSchema, richTextSchema, slugify } from "@/schemas/project";

vi.mock("server-only", () => ({}));

test("slug generation normalizes titles and respects explicit kebab-case edits", () => {
  expect(slugify("  Étude / App 2! ")).toBe("etude-app-2");
  const [project] = developmentProjects();
  expect(projectInputSchema.parse({ ...project, slug: "custom-slug" }).slug).toBe("custom-slug");
  for (const slug of ["Bad Slug", "a--b", "-", "a/", ""]) {
    expect(projectInputSchema.safeParse({ ...project, slug }).success).toBe(false);
  }
});

test("validation rejects invalid covers, taglines, links and malformed publication dates", () => {
  const [project] = developmentProjects();
  for (const invalid of [
    { cover: { ...project.cover, alt: " " } }, { tagline: "x".repeat(141) },
    { links: { live: "javascript:alert(1)" } }, { publishedAt: "invalid" },
  ]) {
    expect(projectInputSchema.safeParse({ ...project, ...invalid }).success).toBe(false);
  }
});

test("rich text rejects nested unsafe links and unsupported node types", () => {
  const link = { type: "link", attrs: { href: "javascript:void(0)" } };
  for (const child of [{ type: "script" }, { type: "text", text: "click", marks: [link] }]) {
    const doc = { type: "doc", content: [{ type: "paragraph", content: [child] }] };
    expect(richTextSchema.safeParse(doc).success).toBe(false);
  }
});

test("owner records do not invent years or publication dates", () => {
  for (const project of developmentProjects()) {
    expect(project.year).toBeNull();
    expect(project).not.toHaveProperty("publishedAt");
  }
});
