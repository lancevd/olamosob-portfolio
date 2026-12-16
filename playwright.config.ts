import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  outputDir: ".next/browser-tests",
  timeout: 60000,
  use: { channel: "chrome", baseURL: "http://localhost:3000" },
});
