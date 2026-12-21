import { chromium, expect } from "@playwright/test";

const baseURL = "http://127.0.0.1:3120";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ baseURL, viewport: {width:390,height:844} });
  const chunks = new Set();
  const violations = [];
  page.on("response", response => {
    if (response.url().startsWith(baseURL + "/_next/static/") && response.request().resourceType() === "script") chunks.add(response.url());
  });
  page.on("console", message => {
    if (/violates.*content security policy/i.test(message.text())) violations.push(message.type());
  });
  await page.addInitScript(() => {
    localStorage.setItem("portfolio.analytics.v1", "decline");
    window.interactions = [];
    new PerformanceObserver(list => {
      for (const event of list.getEntries()) if (event.interactionId) window.interactions.push(event.duration);
    }).observe({ type: "event", durationThreshold: 16, buffered: true });
  });
  for (const path of ["/", "/work", "/work/tenurepage", "/about", "/contact"]) {
    await page.goto(path);
    await page.getByLabel("Open commands").click();
    await page.getByRole("combobox").pressSequentially("work");
    await page.keyboard.press("Escape");
    if (path === "/") await page.getByLabel("Next figure").click();
    await page.waitForTimeout(350);
    console.log(path, "max sampled event ms", await page.evaluate(() => Math.max(0, ...window.interactions)));
  }
  expect(violations).toEqual([]);
  for (const url of chunks) {
    const body = await (await page.request.get(url)).text();
    if (/ProseMirror|@tiptap|@aws-sdk|S3Client|r2\.cloudflarestorage|ADMIN_PASSWORD_HASH|MONGODB_URI|\/api\/admin\/|mongoose\.connect|desk-sidebar/i.test(body)) {
      throw new Error("Review public chunk " + url);
    }
  }
  expect(chunks.size).toBeGreaterThan(0);
  console.log(chunks.size, "public scripts checked");
} finally { await browser.close(); }
