import { checkLaunch } from "./check-launch.mjs";
import { checkInbox } from "./check-inbox.mjs";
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
import { chromium, expect as baseExpect } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 15000 });
// Run after a production build. No login attempts or writes against the owner's database.
const listener = createServer().listen(0, "127.0.0.1");
await once(listener, "listening");
const port = String(listener.address().port);
const origin = "http://127.0.0.1:" + port;
const launch = process.argv.includes("--launch");
if (launch && !process.argv.includes("--build")) throw new Error("Use --launch with --build");
const settings = launch ? { NEXT_PUBLIC_SITE_URL: "https://portfolio.example.org", NEXT_PUBLIC_GA_ID: "G-ISOLATED" } : {};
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
  const { ownerProjects } = await tsImport("./owner-projects.ts", import.meta.url);
  if (process.argv.includes("--build")) {
    const uri = mongo.getUri("portfolio_build");
    const buildDB = await mongoose.createConnection(uri).asPromise();
    try {
      await buildDB.collection("projects").insertMany(ownerProjects());
    } finally { await buildDB.close(); }
    const build = spawn(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
      windowsHide: true, stdio: "inherit",
      env: { ...process.env, ...settings, MONGODB_URI: uri, ENABLE_STORAGE: "false" },
    });
    const [status] = await once(build, "exit");
    if (status !== 0) throw new Error("Isolated build failed");
  }
  listener.close();
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port], {
    windowsHide: true, stdio: ["ignore", "ignore", "pipe"],
    env: {
      ...process.env, ...settings, NODE_ENV: "production", MONGODB_URI: mongo.getUri("portfolio_test"),
      ADMIN_ORIGIN: origin, ENABLE_CONTACT: "true", ENABLE_TURNSTILE: "false", ENABLE_STORAGE: "false", ENABLE_AUTH: "true", ADMIN_EMAIL: email, ADMIN_PASSWORD_HASH: digest.replaceAll("$", "\\".repeat(expandsHash) + "$"),
      IP_HASH_SALT: random(), AUTH_SECRET: random(), AUTH_URL: origin, NEXTAUTH_URL: origin,
    },
  });
  server.stderr.on("data", chunk => {
    const issue = String(chunk).match(/Missing or invalid server settings: [A-Z_, ]+/);
    if (issue) console.error(issue[0]);
  });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(20000);

  for (let i = 0; i < 60; i++) {
    if (await fetch(origin + "/dashboard/login").then(() => true, () => false)) break;
    await delay(500);
  }
  const api = () => page.request.get("/api/admin/overview");
  expect((await api()).status()).toBe(401);
  expect((await page.request.put("/api/admin/resume")).status()).toBe(401);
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
  const projects = ownerProjects();
  const db = await mongoose.createConnection(mongo.getUri("portfolio_test")).asPromise();
  try {
    await db.collection("projects").insertMany(projects);
  } finally {
    await db.close();
  }
  if (launch) await checkLaunch(browser, origin);
  if (process.argv.includes("--public")) {
    const suite = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", "test", "--workers=1", "--reporter=list"], {
      windowsHide: true, stdio: "inherit", env: { ...process.env, PORTFOLIO_TEST_PORT: port },
    });
    const [status] = await once(suite, "exit");
    if (status !== 0) process.exitCode = 1;
  }
  await page.reload();
  for (const project of projects) {
    await expect(page.getByRole("link", { name: project.title })).toHaveAttribute("href", "/work/" + project.slug);
  }
  await page.screenshot({ path: ".next/dashboard-desktop.png" });
  const sidebar = page.getByRole("navigation");
  await expect(sidebar).toBeVisible();
  await sidebar.getByText("Résumé").click();
  await expect(page.getByRole("heading", { name: "Résumé", exact: true })).toBeVisible();
  await expect(page.getByText("Enable Cloudflare R2 to manage your PDF.")).toBeVisible();
  await sidebar.getByText("Projects").click();
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await expect(sidebar.getByText("Projects")).toHaveAttribute("aria-current", "page");
  const button = name => page.getByRole("button", { name, exact: true });
  await page.screenshot({ path: ".next/projects.png" });
  await page.getByRole("searchbox").fill("eval");
  await expect(page.getByText("Nimmart", { exact: true })).toHaveCount(0);
  await page.getByRole("searchbox").clear();
  await button("Move Eval Hive up").click();
  await expect(page.getByRole("status")).toContainText("position 1");
  await button("Feature Eval Hive").click();
  await expect(button("Feature Eval Hive")).toHaveAttribute("aria-pressed", "false");
  await page.getByText("New project").click();
  await page.getByLabel("Title", { exact: true }).fill("Private browser check");
  await expect(page.getByRole("status")).toContainText("automatically", { timeout: 20000 });
  const editURL = page.url();
  await page.reload();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Private browser check");
  await button("Case study").click();
  const problem = page.getByRole("textbox", { name: "problem" });
  await problem.fill("Private section");
  await expect(page.getByRole("status")).toContainText("automatically", { timeout: 20000 });
  await page.goto(editURL + "/preview");
  await expect(page.getByText("Private section")).toBeVisible();
  const anonymous = await browser.newPage({ baseURL: origin });
  await anonymous.addInitScript(() => localStorage.setItem("portfolio.analytics.v1", "decline"));
  const denied = await anonymous.request.get(editURL + "/preview", { maxRedirects: 0 });
  expect(denied.status()).toBe(307);
  await page.goto(editURL);
  await page.getByLabel("Tagline").fill("Preview before saving");
  await button("Preview").click();
  await expect(page.getByText("Preview before saving")).toBeVisible();
  await button("Return to editor").click();
  page.on("dialog", dialog => dialog.accept());
  await button("Delete project").click();
  await page.waitForURL("**/dashboard/projects?deleted=1");
  console.log("Search, reorder, feature, draft autosave, rich text, previews and delete passed");
  const live = projects[0];
  await page.locator(".project-name").filter({ hasText: live.title }).click();
  await button("Preview").click();
  await expect(page.locator(".live-preview h1")).toContainText(live.title);
  await button("Return to editor").click();
  await page.getByLabel("Slug", { exact: true }).fill("isolated-publication-check");
  await button("Save changes").click();
  await expect(page.getByRole("status")).toContainText("Published changes saved", { timeout: 15000 });
  const checkPublic = async expected => {
    const response = await anonymous.request.get("/work/isolated-publication-check");
    const html = await response.text();
    if (expected === 404) {
      expect(html).not.toContain(live.tagline);
      expect(html).toContain("Page not found");
      if (response.status() === 200) {
        // A streamed Next.js not-found shell has already sent HTTP headers.
        expect(html).toContain("noindex");
        await expect.poll(async () => (await anonymous.request.get("/work/isolated-publication-check")).status()).toBe(404);
      } else expect(response.status()).toBe(404);
    } else {
      expect(response.status()).toBe(200);
      expect(html).toContain(live.tagline);
    }
    if (launch) {
      const sitemap = await (await anonymous.request.get("/sitemap.xml")).text();
      expect(sitemap.includes("/work/isolated-publication-check")).toBe(expected === 200);
      expect(sitemap).not.toContain("/dashboard");
    }
    await anonymous.goto("/about");
    await anonymous.getByLabel("Open commands").click();
    await anonymous.getByRole("combobox").fill("isolated-publication-check");
    await expect(anonymous.getByRole("option", { name: /Nimmart/ })).toHaveCount(expected === 200 ? 1 : 0);
    await anonymous.keyboard.press("Escape");
    for (const path of ["/", "/work"]) {
      const listing = await (await anonymous.request.get(path)).text();
      expect(listing.includes("/work/isolated-publication-check")).toBe(expected === 200);
      expect(listing.includes('href="/work/' + live.slug + '"')).toBe(false);
    }
  };
  await checkPublic(200);
  await button("Unpublish").click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  await checkPublic(404);
  await button("Publish").click();
  await expect(page.getByRole("status")).toContainText("Published changes saved");
  await checkPublic(200);
  await anonymous.close();
  await page.goto("/dashboard/projects");
  console.log("Public slug, unpublish and republish without redeploy passed");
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
  await checkInbox(page, browser, origin);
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
