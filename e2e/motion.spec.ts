import { test, expect } from "@playwright/test";

test("command search, focus trap, verified profiles and keyboard project navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("system theme")).toHaveAttribute("data-state", "on");
  const opener = page.getByLabel("Open commands");
  const search = page.getByRole("combobox");
  await opener.click();
  await expect(search).toBeFocused();
  const dialog = page.getByRole("dialog");
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await expect(page.locator("footer a", { hasText: "GitHub" })).toHaveAttribute("href", "https://github.com/lancevd");
  await expect(page.locator("footer a", { hasText: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/winner-mosob/");
  await page.keyboard.press("Meta+k");
  await search.fill("custom orders");
  await expect(page.getByRole("option", { name: /Nimmart/ })).toHaveAttribute("aria-selected", "true");
  await search.fill("eval-hive");
  await expect(page.getByRole("option", { name: /Eval Hive/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/work\/eval-hive$/);
  await expect(page.locator("header nav [aria-current]")).toHaveText("Work");
  await page.keyboard.press("Control+k");
  await search.fill("cookie preferences");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("status")).toContainText("No optional cookies");
  await page.keyboard.press("Escape");
});

for (const mode of ["motion", "reduced", "unsupported"] as const) {
  test("case study navigation with " + mode + " transitions", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    if (mode === "unsupported") await page.addInitScript(() => {
      Object.defineProperty(document, "startViewTransition", { value: undefined });
    });
    await page.emulateMedia({ reducedMotion: mode === "reduced" ? "reduce" : "no-preference" });
    await page.goto(mode === "motion" ? "/work" : "/");
    await expect(page.getByLabel("system theme")).toHaveAttribute("data-state", "on");
    const card = page.locator(".project-link").first();
    const slug = (await card.getAttribute("href"))!.split("/").pop()!;
    const title = await card.locator("h3 span").innerText();
    const cover = card.locator(".crop");
    await cover.hover();
    if (mode === "reduced") {
      await expect(cover.locator(".spotlight")).toHaveCSS("display", "none");
      await expect(card).toHaveCSS("transform", "none");
    } else {
      await expect(cover.locator(".spotlight")).toHaveCSS("opacity", "1");
    }
    await page.evaluate(() => {
      const names = new Set<string>();
      document.addEventListener("animationstart", event => {
        if (event.pseudoElement.startsWith("::view-transition")) {
          names.add(event.pseudoElement);
          document.documentElement.dataset.pairs = [...names].join(" ");
        }
      });
    });
    await card.click();
    await expect(page.locator(".study h1")).toContainText(title, { timeout: 20000 });
    if (mode === "motion") {
      await expect(page.locator("html")).toHaveAttribute("data-pairs", new RegExp("cover-" + slug));
      await expect(page.locator("html")).toHaveAttribute("data-pairs", new RegExp("title-" + slug));
    } else {
      expect(await page.locator("html").getAttribute("data-pairs")).toBeNull();
    }
    expect(errors).toEqual([]);
  });
}
