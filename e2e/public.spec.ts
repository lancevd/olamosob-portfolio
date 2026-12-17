import { test, expect } from "@playwright/test";

// Read-only checks for the owner catalog or the isolated development preview.
for (const width of [390, 1280]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`public pages at ${width}px in ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (log) => { if (log.type() === "error") errors.push(log.text().slice(0,200)); });
      for (const path of ["/", "/work", "/work/nimmart", "/work/eval-hive", "/work/tenurepage", "/work/kingdrumz-empire", "/about", "/contact"]) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
        await expect(page.locator("main h1")).toBeVisible();
        if (path === "/") {
          await expect(page.getByText("Visit Nimmart live")).toHaveAttribute("href", "https://nimmart.com/");
        }
        if (path === "/work") {
          await expect(page.locator(".project")).toHaveCount(4);
          await page.getByLabel("Technology").selectOption("Docker");
          await expect(page.locator(".project")).toHaveCount(1);
          await expect(page.locator(".project")).toContainText("Nimmart");
        }
        if (path.startsWith("/work/")) {
          await expect(page.locator(".study-body article section")).toHaveCount(6);
          await expect(page.locator(".cover img")).toBeVisible();
          await expect(page.locator(".cover img")).toHaveJSProperty("complete", true);
          expect(await page.locator(".cover img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
          const step = page.locator(".cutaway button").nth(1);
          await step.click();
          await expect(step).toHaveAttribute("aria-expanded", "true");
          await expect(page.locator("#detail-1")).toBeVisible();
          await expect(page.getByText("Next project")).toBeVisible();
        }
        if (path === "/contact") {
          await expect(page.locator("main a[href='mailto:olamosob@gmail.com']")).toBeVisible();
          const { enabled } = await (await page.request.get("/api/contact")).json();
          const send = page.getByRole("button", { name: "Send message" });
          if (enabled) await expect(send).toBeEnabled({ timeout: 10000 });
          else await expect(send).toBeDisabled();
          await page.getByLabel("Email").fill("oops");
          await page.getByLabel("Message").focus();
          await expect(page.getByText("Enter a valid email address.")).toBeVisible();
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
      }
      expect(errors).toEqual([]);
    });
  }
}

test("draft and missing case studies respond with real 404s", async ({ request }) => {
  for (const slug of ["private-preview", "missing-case"]) {
    const response = await request.get("/work/" + slug);
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain("Page not found");
  }
});
