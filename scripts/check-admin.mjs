import { existsSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:net";
import mongoose from "mongoose";
import { tsImport } from "tsx/esm/api";
import { hash } from "bcryptjs";
import { MongoMemoryServer } from "mongodb-memory-server";
import { chromium, expect } from "@playwright/test";

// Run after a production build. No login attempts or writes against the owner's database.
const listener = createServer().listen(0, "127.0.0.1");
await once(listener, "listening");
const port = String(listener.address().port);
const origin = "http://127.0.0.1:" + port;
const email = "admin@example.org";
const random = () => randomBytes(32).toString("hex");
const password = random();
// Next expands process values when the same key appears in an env file.
const expandsHash = [".env.production.local", ".env.local", ".env.production", ".env"]
  .filter(file => existsSync(file) && /^\s*ADMIN_PASSWORD_HASH\s*=/m.test(readFileSync(file, "utf8"))).length;
const digest = await hash(password, 10);
const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
let server, browser;
try {
  listener.close();
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port], {
    windowsHide: true, stdio: "ignore",
    env: {
      ...process.env, NODE_ENV: "production", MONGODB_URI: mongo.getUri("portfolio_test"),
      ENABLE_AUTH: "true", ADMIN_EMAIL: email, ADMIN_PASSWORD_HASH: digest.replaceAll("$", "\\".repeat(expandsHash) + "$"),
      IP_HASH_SALT: random(), AUTH_SECRET: random(), AUTH_URL: origin, NEXTAUTH_URL: origin,
    },
  });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(12000);
  for (let i = 0; i < 60; i++) {
    if (await fetch(origin + "/dashboard/login").then(() => true, () => false)) break;
    await delay(500);
  }
  const api = () => page.request.get("/api/admin/overview");
  expect((await api()).status()).toBe(401);
  const login = await page.goto("/dashboard");
  expect(page.url()).toBe(origin + "/dashboard/login");
  expect(login.headers()["x-robots-tag"]).toContain("noindex");
  expect(login.headers()["cache-control"]).toContain("no-store");
  console.log("Anonymous redirect, headers and API denial passed");
  async function submit(address, value) {
    await page.getByLabel("Email").fill(address);
    await page.getByLabel("Password").fill(value);
    await page.getByRole("button", { name: "Sign in" }).click();
  }
  await submit(email, random());
  const error = await page.getByRole("alert").innerText();
  await submit("unknown@example.org", password);
  await expect(page.getByRole("alert")).toHaveText(error);
  console.log("Generic errors passed");
  await submit(email, password);
  await page.waitForURL(origin + "/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const response = await api();
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(await response.json()).toEqual({ projects: 0, unread: 0, items: [], recent: [] });
  const home = await page.reload();
  expect(home.headers()["cache-control"]).toContain("no-store");
  expect(home.headers()["x-robots-tag"]).toContain("noindex");
  const { ownerProjects } = await tsImport("./owner-projects.ts", import.meta.url);
  const projects = ownerProjects();
  const db = await mongoose.createConnection(mongo.getUri("portfolio_test")).asPromise();
  try {
    await db.collection("projects").insertMany(projects);
  } finally {
    await db.close();
  }
  await page.reload();
  for (const project of projects) {
    await expect(page.getByRole("link", { name: project.title })).toHaveAttribute("href", "/work/" + project.slug);
  }
  await page.screenshot({ path: ".next/dashboard-desktop.png" });
  const sidebar = page.getByRole("navigation");
  await expect(sidebar).toBeVisible();
  await sidebar.getByText("Projects").click();
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect(sidebar.getByText("Projects")).toHaveAttribute("aria-current", "page");
  await page.setViewportSize({ width: 360, height: 760 });
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(sidebar).toBeVisible();
  await page.screenshot({ path: ".next/dashboard-mobile.png" });
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await sidebar.getByText("Messages").click();
  await expect(page.getByRole("heading", { name: "Messages", exact: true })).toBeVisible();
  await menu.click();
  await expect(sidebar).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(origin + "/dashboard/login");
  expect((await api()).status()).toBe(401);
  console.log("Login, private overview, mobile layout, sign-out and session rejection passed");
} finally {
  await browser?.close();
  server?.kill();
  await mongo.stop();
}
