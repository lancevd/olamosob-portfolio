import { expect, test } from "@playwright/test";

test("isolated form checks submission, rate limit, retry and success", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/contact", async (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ json: { enabled: true, ticket: "browser-only" } });
    }
    attempts++;
    expect(route.request().postDataJSON()).toMatchObject({ ticket: "browser-only", website: "" });
    if (attempts === 1) {
      return route.fulfill({ status: 429, headers: { "Retry-After": "120" }, json: { error: "limit" } });
    }
    return route.fulfill({ status: 201, json: { ok: true } });
  });
  await page.goto("/contact");
  const send = page.getByRole("button", { name: "Send message" });
  await expect(send).toBeDisabled();
  await page.getByLabel("Name").fill("Visitor");
  await page.getByLabel("Email").fill("visitor@example.org");
  await page.getByLabel("Message").fill("Browser verification");
  await send.click();
  await expect(page.getByRole("status")).toContainText("try again in 2 min");
  await expect(page.getByLabel("Message")).toHaveValue("Browser verification");
  await send.click();
  await expect(page.getByRole("status")).toContainText("your message was received");
  await page.getByRole("button", { name: "Write another message" }).click();
  await expect(page.getByLabel("Message")).toHaveValue("");
  expect(attempts).toBe(2);
});
