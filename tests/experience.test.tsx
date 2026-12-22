// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ExperienceEditor } from "@/app/dashboard/experience/editor";
import { experienceSchema } from "@/schemas/experience";

const role = { organization: "Thryvv Wellness", role: "Software Developer", start: "2025-01", end: null };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test("only valid CV fields and date ranges are accepted", () => {
  for (const patch of [{ start: "2024-13" }, { end: "2024-01" }, { role: " " }, { description: "extra" }]) {
    expect(experienceSchema.safeParse({version:1,entries:[{...role,...patch}]}).success).toBe(false);
  }
});

test("the editor publishes ordered roles and preserves current dates", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ok:true}));
  vi.stubGlobal("fetch",fetcher);
  vi.stubGlobal("confirm",() => true);
  render(<ExperienceEditor initial={{ version:1, entries:[role] }}/>);
  const click = (name: string) => fireEvent.click(screen.getByRole("button",{name}));
  click("Add position");
  for (const [name,value] of [["Organization","Linguistics Island"],["Role","Software Engineer"],["Start month","2025-05"]]) {
    fireEvent.change(screen.getAllByLabelText(name)[1], {target:{value}});
  }
  click("Move position 2 up");
  click("Save changes");
  await screen.findByText("Experience updated on About.");
  expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({version:1,entries:[
    {organization:"Linguistics Island",role:"Software Engineer",start:"2025-05",end:null},role
  ]});
  click("Remove position 1");
  expect(screen.getAllByLabelText("Organization")).toHaveLength(1);
  click("Discard changes");
  expect(screen.getAllByLabelText("Organization")).toHaveLength(2);
});
