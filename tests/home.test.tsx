// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { Projects } from "@/components/site/projects";
import Home from "@/app/(site)/page";
import { site, siteSchema } from "@/content/site";

vi.mock("@/lib/projects/catalog", () => ({ catalog: async () => [] }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

test("home displays the configured headline", async () => {
  render(await Home());
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(site.hero.headline);
});

test("site config rejects unsafe links and placeholder addresses", () => {
  expect(siteSchema.safeParse({ ...site, socials: { github: "javascript:void(0)" } }).success).toBe(false);
  expect(siteSchema.safeParse({ ...site, email: "TODO" }).success).toBe(false);
});

test("empty and unavailable catalogs have different public fallbacks", () => {
  const view = render(<Projects projects={[]} />);
  expect(view.container.textContent).toContain("No projects");
  view.rerender(<Projects projects={null} />);
  expect(view.container.textContent).toContain("temporarily unavailable");
});
