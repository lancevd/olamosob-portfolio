import { test, expect } from "@playwright/test";

test("system theme, first frame, keyboard commands and responsive shell", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (log) => { if (log.type() === "error") errors.push(log.text().slice(0, 300)); });
  await page.addInitScript(() => {
    function firstFrame() {
      if (!document.querySelector("main")) return requestAnimationFrame(firstFrame);
      document.documentElement.dataset.initialScheme = getComputedStyle(document.body).backgroundColor;
    }
    requestAnimationFrame(firstFrame);
  });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-initial-scheme", "rgb(9, 9, 11)");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveClass(/light/);
  await page.getByLabel("dark theme", { exact: true }).click();
  await expect(html).toHaveClass(/dark/);
  await page.reload();
  await expect(html).toHaveAttribute("data-initial-scheme", "rgb(9, 9, 11)");
  await expect(page.getByLabel("dark theme")).toHaveAttribute("data-state", "on");
  await page.getByLabel("light theme").click();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(html).toHaveAttribute("data-initial-scheme", "rgb(250, 250, 250)");
  await expect(page.getByLabel("light theme")).toHaveAttribute("data-state", "on");
  const opener = page.getByLabel("Open commands");
  await opener.focus();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("About");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "About" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await page.getByLabel("Next figure").click();
  await expect(page.locator("figcaption")).toContainText("Orbit");
  await page.getByLabel("system theme").click();
  await expect(html).toHaveClass(/dark/);
  for (const width of [320,390,760,768,1024,1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByLabel("Open menu");
  await menu.click();
  await page.getByRole("dialog").getByText("Contact").click();
  await expect(page.getByRole("dialog", { name: "Contact" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  expect(errors).toEqual([]);
});
