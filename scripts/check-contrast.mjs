import { chromium, expect } from "@playwright/test";

// Pass a local axe-core browser bundle, such as the one installed with Lighthouse.
const axe = process.argv[2];
if (!axe) throw new Error("Pass the path to axe.min.js");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const failures = [];
  for (const colorScheme of ["light", "dark"]) {
    const page = await browser.newPage({ baseURL: "http://127.0.0.1:3120", colorScheme, reducedMotion:"reduce" });
    for (const path of ["/", "/about", "/work", "/work/tenurepage", "/work/nimmart", "/work/kingdrumz-empire", "/work/eval-hive", "/contact"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveClass(new RegExp(colorScheme));
      await page.addScriptTag({ path: axe });
      const issues = await page.evaluate(async () => {
        const result = await window.axe.run(document, {runOnly: ["color-contrast"]});
        return result.violations.flatMap(v => v.nodes.map(n => n.target.join(" ")));
      });
      if (issues.length) failures.push({colorScheme, path, issues});
    }
    await page.close();
  }
  expect(failures).toEqual([]);
  console.log("No automated contrast violations across eight routes in both themes");
} finally { await browser.close(); }
