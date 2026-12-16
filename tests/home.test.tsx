// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "@/app/page";

test("home identifies the portfolio", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "Portfolio", level: 1 })).toBeTruthy();
});
