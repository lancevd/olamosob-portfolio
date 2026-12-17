// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ContactForm } from "@/components/site/contact-form";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("disabled service explains the issue and does not send", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ enabled: false }));
  vi.stubGlobal("fetch", fetcher);
  render(<ContactForm />);
  await screen.findByText(/temporarily unavailable/);
  const send = screen.getByRole("button", { name: "Send message" });
  expect(send.hasAttribute("disabled")).toBe(true);
  fireEvent.click(send);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test("after validation a failed send preserves the draft until success", async () => {
  const fetcher = vi.fn()
    .mockResolvedValueOnce(Response.json({ enabled: true, ticket: "signed" }))
    .mockResolvedValueOnce(Response.json({ error: "unavailable" }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ok: true }, { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  render(<ContactForm />);
  const send = screen.getByRole("button", { name: "Send message" });
  expect(send.hasAttribute("disabled")).toBe(true);
  await waitFor(() => expect(send.hasAttribute("disabled")).toBe(false), { timeout: 6000 });
  fireEvent.click(send);
  await screen.findByText("Enter a valid email address.");
  expect(fetcher).toHaveBeenCalledTimes(1);
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Visitor" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "visitor@example.org" } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: "My message" } });
  fireEvent.click(send);
  await screen.findByText(/temporarily unavailable/);
  expect(screen.getByDisplayValue("My message")).toBeTruthy();
  expect(JSON.parse(fetcher.mock.calls[1][1].body)).toMatchObject({ website: "", ticket: "signed" });
  fireEvent.click(send);
  await screen.findByText("Thanks, your message was received.");
  expect(screen.queryByDisplayValue("My message")).toBeNull();
}, 12000);
