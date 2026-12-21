import { briefs } from "../scripts/briefs";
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
      for (const path of ["/", "/work", "/work/nimmart", "/work/eval-hive", "/work/tenurepage", "/work/kingdrumz-empire", "/work/healthforce24", "/about", "/contact"]) {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
        await expect(page.locator("main h1")).toBeVisible();
        if (path === "/") {
          const first = await page.locator(".project h3").first().innerText();
          const featured = briefs.find(project => project.title === first);
          expect(featured).toBeDefined();
          await expect(page.getByText("Visit " + first + " live")).toHaveAttribute("href", featured!.live);
        }
        if (path === "/work") {
          await expect(page.locator(".project")).toHaveCount(briefs.length);
          await expect(page.getByLabel("Technology")).toHaveCount(0);
          await expect(page.locator(".project h3").filter({ hasText: "Nimmart" })).toHaveCount(1);
        }
        if (path.startsWith("/work/")) {
          await expect(page.locator(".study-body article section")).toHaveCount(6);
          if (path !== "/work/healthforce24") {
            await expect(page.locator(".metrics > div")).toHaveCount(3);
            await expect(page.locator("#decisions h3").first()).toBeVisible();
            await expect(page.locator(".study-body")).not.toContainText("[confirm]");
          }
          await expect(page.locator(".cover img")).toBeVisible();
          await expect(page.locator(".cover img")).toHaveJSProperty("complete", true, { timeout: 15000 });
          expect(await page.locator(".cover img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
          await expect(page.locator(".cover img")).toHaveAttribute("src", /^(https:\/\/|\/_next\/image\?url=(?:https%3A|%2Fcovers%2F))/);
          if (await page.locator(".cutaway").count()) {
            const step = page.locator(".cutaway button").nth(1);
            await step.click();
            await expect(step).toHaveAttribute("aria-expanded", "true");
            await expect(page.locator("#detail-1")).toBeVisible();
          }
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

test("draft and missing case studies stay private and resolve to 404", async ({ request }) => {
  for (const slug of ["private-preview", "missing-case"]) {
    const response = await request.get("/work/" + slug);
    const html = await response.text();
    expect(html).toContain("Page not found");
    expect(html).not.toContain('class="wrap inner study"');
    if (response.status() === 200) {
      // A cold production route can start streaming before Next resolves notFound().
      expect(html).toContain("noindex");
      await expect.poll(async () => (await request.get("/work/" + slug)).status()).toBe(404);
    } else {
      expect(response.status()).toBe(404);
    }
  }
});
