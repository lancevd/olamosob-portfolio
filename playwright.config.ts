import { defineConfig } from "@playwright/test";

const port = Number(process.env.PORTFOLIO_TEST_PORT);
const baseURL = Number.isInteger(port) && port > 0 && port <= 65535
  ? "http://127.0.0.1:" + port : "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  outputDir: ".next/browser-tests",
  timeout: 60000,
  use: { channel: "chrome", baseURL,
    storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: "portfolio.analytics.v1", value: "decline" }] }] } },
});
