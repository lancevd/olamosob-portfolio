// Capture the site's actual vector artwork, brand and self-hosted fonts once.
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("http://127.0.0.1:3120/");
  await page.locator(".drawing svg").waitFor();
  await page.evaluate(async () => {
    const brand = document.querySelector(".brand svg").cloneNode(true);
    const name = document.querySelector(".brand").getAttribute("aria-label").replace(/ home$/, "");
    const figure = document.querySelector(".drawing").cloneNode(true);
    const heading = document.createElement("div");
    heading.textContent = name.replace(" Mosobalaje", "\nMosobalaje");
    const role = document.createElement("div");
    role.textContent = document.querySelector("h1").innerText.replace(/\s+/g," ");
    brand.style.cssText = "position:absolute;left:72px;top:72px;color:var(--accent);width:72px;height:54px";
    heading.style.cssText = "position:absolute;left:68px;top:222px;font-size:78px;line-height:1.02;letter-spacing:-.068em;font-weight:650;white-space:pre";
    role.style.cssText = "position:absolute;left:72px;bottom:72px;font:28px var(--font-geist-mono);color:var(--accent)";
    figure.style.cssText = "width:530px;position:absolute;right:48px;top:50px";
    document.body.replaceChildren(brand,heading,role,figure);
    await document.fonts.ready;
  });
  await page.screenshot({ path: "public/share.png" });
} finally { await browser.close(); }
