// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "@/app/page";
import { site, siteSchema } from "@/content/site";

test("home displays the configured headline", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(site.hero.headline);
});

test("site config rejects unsafe links and placeholder addresses", () => {
  expect(siteSchema.safeParse({ ...site, socials: { github: "javascript:void(0)" } }).success).toBe(false);
  expect(siteSchema.safeParse({ ...site, email: "TODO" }).success).toBe(false);
});
