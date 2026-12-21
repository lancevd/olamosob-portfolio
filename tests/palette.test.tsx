// @vitest-environment jsdom
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Palette } from "@/components/site/palette";
import { ResumeAvailable } from "@/components/site/resume-link";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

test("keyboard selection finds a case study by tagline and navigates to its slug", async () => {
  const close = vi.fn();
  render(<Palette projects={[{ title: "Nimmart", slug: "nimmart", tagline: "Custom orders before checkout" }]} close={close}/>);
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: "checkout" } });
  await waitFor(() => expect(screen.getByRole("option", { name: /Nimmart/ }).getAttribute("aria-selected")).toBe("true"));
  fireEvent.keyDown(input, { key: "Enter" });
  expect(push).toHaveBeenCalledWith("/work/nimmart");
  expect(close).toHaveBeenCalledOnce();
});

test("the résumé command requires a published PDF and project outages leave navigation usable", () => {
  const view = render(<Palette projects={null} close={vi.fn()}/>);
  expect(screen.queryByText("Download résumé")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("unavailable");
  expect(screen.getByText("Open GitHub")).toBeTruthy();
  expect(screen.getByText("Open LinkedIn")).toBeTruthy();
  view.rerender(<ResumeAvailable value={true}><Palette projects={[]} close={vi.fn()}/></ResumeAvailable>);
  expect(screen.getByText("Download résumé")).toBeTruthy();
  expect(screen.getByText("Work")).toBeTruthy();
});


test("the résumé shortcut outranks fuzzy matches in long project descriptions", async () => {
  render(<ResumeAvailable value={true}><Palette projects={[{ title: "Project", slug: "project", tagline: "Resume a timed test" }]} close={vi.fn()}/></ResumeAvailable>);
  for (const value of ["resume", "CV", "résumé"]) {
    fireEvent.change(screen.getByRole("combobox"), { target: { value } });
    await waitFor(() => expect(screen.getByRole("option", { name: "Download résumé" }).getAttribute("aria-selected")).toBe("true"));
  }
});
