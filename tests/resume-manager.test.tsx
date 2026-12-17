// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ResumeManager } from "@/app/dashboard/resume/resume-manager";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("upload requires selection and confirmation, sends a PDF, then refreshes the dashboard", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true }));
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("confirm", vi.fn().mockReturnValueOnce(false).mockReturnValue(true));
  render(<ResumeManager info={null}/>);
  const publish = screen.getByRole("button", { name: "Publish résumé" });
  const choose = screen.getByLabelText(/Choose an unencrypted PDF/);
  expect(publish.hasAttribute("disabled")).toBe(true);
  fireEvent.change(choose, { target: { files: [new File(["invalid"], "invalid.txt")] } });
  expect(screen.getByRole("alert").textContent).toContain("PDF");
  fireEvent.change(choose, { target: { files: [new File(["%PDF-"], "resume.pdf", { type: "application/pdf" })] } });
  fireEvent.click(publish);
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(publish);
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(fetcher).toHaveBeenCalledWith("/api/admin/resume", expect.objectContaining({
    method: "PUT", body: JSON.stringify({ version: null, pdf: btoa("%PDF-") }),
  }));
  expect(screen.getByRole("status").textContent).toBe("Résumé published.");
});
