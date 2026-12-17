import { createRequire } from "node:module";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { presign, verifyObject, deleteOwned } from "../src/lib/storage/r2";

async function main() {
  const next = createRequire(require.resolve("next/package.json"));
  next("@next/env").loadEnvConfig(process.cwd(), true);
  if (process.env.ENABLE_STORAGE !== "true") throw new Error("disabled");
  const image = await sharp("public/art/nimmart.svg").resize(120, 75).png().toBuffer();
  const signed = await presign({ filename: "portfolio-check.png", contentType: "image/png", size: image.length });
  const preflight = await fetch(signed.uploadUrl, { method: "OPTIONS", headers: {
    Origin: "http://localhost:3000", "Access-Control-Request-Method": "PUT",
    "Access-Control-Request-Headers": "content-type,if-none-match",
  } });
  console.log("CORS preflight", preflight.status, preflight.headers.get("access-control-allow-origin") === "http://localhost:3000");
  const direct = process.argv.includes("--storage-only") && !preflight.ok;
  if (process.argv.includes("--preflight") || (!preflight.ok && !direct)) {
    if (!preflight.ok) {
      const code = (await preflight.text()).match(/<Code>([a-zA-Z]+)<\/Code>/)?.[1];
      console.log("Preflight error", code ?? "CORS");
      process.exitCode = 1;
    }
    return;
  }
  const browser = direct ? null : await chromium.launch({ channel: "chrome" });
  let uploaded = false;
  try {
    let status: number;
    if (browser) {
    const page = await browser.newPage();
    await page.route("http://localhost:3000/asset-check", route => route.fulfill({
      contentType: "text/html", body: "<!doctype html><title>Upload check</title>",
    }));
    await page.goto("http://localhost:3000/asset-check");
    page.on("response", response => console.log("Storage response", response.status()));
    page.on("requestfailed", request => console.log("Browser network failure", request.failure()?.errorText));
    status = await page.evaluate(async ({ url, data }) => {
      const response = await fetch(url, {
        method: "PUT", headers: { "Content-Type": "image/png", "If-None-Match": "*" },
        body: Uint8Array.from(data),
      });
      return response.status;
    }, { url: signed.uploadUrl, data: Array.from(image) });
    } else {
      const put = await fetch(signed.uploadUrl, {
        method: "PUT", body: Uint8Array.from(image), headers: { "Content-Type": "image/png", "If-None-Match": "*" },
      });
      status = put.status;
      if (!put.ok) console.log("Storage error", (await put.text()).match(/<Code>([A-Za-z]+)<\/Code>/)?.[1]);
    }
    console.log(browser ? "Browser PUT status" : "Storage PUT status", status);
    if (status < 200 || status >= 300) throw new Error("upload failed");
    uploaded = true;
    await verifyObject({ key: signed.key, url: signed.publicUrl, width: 120, height: 75, alt: "Nimmart" });
    console.log("R2 object and dimensions verified");
    const response = await fetch(signed.publicUrl, { signal: AbortSignal.timeout(15000) });
    if (!response.ok || !Buffer.from(await response.arrayBuffer()).equals(image)) throw new Error("public asset unavailable");
    console.log("Public bytes verified");
  } finally {
    await browser?.close();
    if (uploaded) {
      console.log("Temporary key for cleanup", signed.key);
      await deleteOwned({ key: signed.key, url: signed.publicUrl });
      console.log("Temporary object removed");
    }
  }
}

main().catch(error => {
  console.error("R2 verification failed", error.name, error.code ?? error.cause?.code ?? "", error.stack?.match(/check-r2.ts:\d+/)?.[0], error.$metadata?.httpStatusCode ?? "");
  process.exitCode = 1;
});
