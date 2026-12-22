import { takeAttempt } from "@/lib/rate-limit";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { listPublishedProjects, getPublishedProject } from "@/lib/projects/public";
import { listAdminProjects } from "@/lib/projects/admin";
import { ProjectModel } from "@/models/project";
import { ContactMessageModel } from "@/models/contact-message";
import { RateLimitModel } from "@/models/rate-limit";
import { developmentProjects, seedDevelopment } from "../scripts/development-projects";
import { cacheTag } from "next/cache";

const requireAdmin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/guard", () => ({ requireAdmin }));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn() }));

let mongo: MongoMemoryServer;
beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  vi.stubEnv("MONGODB_URI", mongo.getUri("portfolio_test"));
  const first = connectDB();
  expect(connectDB()).toBe(first);
  await first;
  await Promise.all([ProjectModel.init(), ContactMessageModel.init(), RateLimitModel.init()]);
}, 600000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  vi.unstubAllEnvs();
}, 30000);

test("MongoDB enforces the project, inbox and TTL indexes", async () => {
  expect(await ProjectModel.listIndexes()).toEqual(expect.arrayContaining([
    expect.objectContaining({ key: { slug: 1 }, unique: true }),
    expect.objectContaining({ key: { status: 1, order: 1 } }),
  ]));
  expect(await ContactMessageModel.listIndexes()).toContainEqual(
    expect.objectContaining({ key: { status: 1, createdAt: -1 } }));
  expect(await RateLimitModel.listIndexes()).toEqual(expect.arrayContaining([
    expect.objectContaining({ key: { key: 1 }, unique: true }),
    expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }),
  ]));
});

test("seed is repeatable, preserves owner changes and refuses other targets", async () => {
  expect(await seedDevelopment()).toBe(5);
  await ProjectModel.updateOne({ slug: "nimmart" }, { title: "Edited" });
  const before = await ProjectModel.find().sort("slug").lean();
  expect(await seedDevelopment()).toBe(0);
  expect(await ProjectModel.find().sort("slug").lean()).toEqual(before);
  expect(before).toHaveLength(5);
  expect(before[0]).toHaveProperty("createdAt");
  await expect(ProjectModel.create(developmentProjects()[0])).rejects.toMatchObject({ code: 11000 });
  try {
    vi.stubEnv("NODE_ENV", "production");
    await expect(seedDevelopment()).rejects.toThrow("non-production");
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("MONGODB_URI", mongo.getUri("other"));
    await expect(seedDevelopment()).rejects.toThrow("non-production");
  } finally {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("MONGODB_URI", mongo.getUri("portfolio_test"));
  }
});

test("public reads order featured records, cap at four, tag results and hide drafts", async () => {
  await seedDevelopment();
  const [project] = developmentProjects();
  await ProjectModel.create([
    { ...project, slug: "hidden", status: "draft" },
    { ...project, slug: "extra", order: 6 },
    { ...project, slug: "not-featured", featured: false },
  ]);
  const featured = await listPublishedProjects(true);
  expect(featured.map((p) => p.slug)).toEqual(["nimmart", "eval-hive", "tenurepage", "kingdrumz-empire"]);
  expect(await listPublishedProjects()).toHaveLength(7);
  expect(await getPublishedProject("hidden")).toBeNull();
  expect(await getPublishedProject("missing")).toBeNull();
  expect(await getPublishedProject("../oops")).toBeNull();
  const published = await getPublishedProject("eval-hive");
  expect(published?.title).toBe("Eval Hive");
  expect(published).not.toHaveProperty("_id");
  expect(cacheTag).toHaveBeenCalledWith("projects", "project:eval-hive");
  requireAdmin.mockRejectedValueOnce(new Error("Denied"));
  await expect(listAdminProjects()).rejects.toThrow("Denied");
  const admin = await listAdminProjects();
  expect(admin.find((p) => p.slug === "hidden")?.status).toBe("draft");
});

test("invalid documents fail and valid messages get defaults", async () => {
  const [project] = developmentProjects();
  await expect(ProjectModel.create({ ...project, slug: "invalid", sections: {} })).rejects.toThrow();
  await expect(RateLimitModel.create({ key: "test", count: -1, expiresAt: new Date() })).rejects.toThrow();
  const message = { email: "test@example.com", name: "Test", message: "Hello" };
  await expect(ContactMessageModel.create({ ...message, ipHash: "127.0.0.1" })).rejects.toThrow();
  const saved = await ContactMessageModel.create({ ...message, ipHash: "a".repeat(64) });
  expect(saved.status).toBe("new");
  expect(saved.toObject()).not.toHaveProperty("emailNotified");
});

test("concurrent login attempts share five slots and reset after 15 minutes", async () => {
  const key = "login:isolated";
  const results = await Promise.all(Array.from({ length: 9 }, () => takeAttempt(key, 900000)));
  expect(results.filter(value => !value)).toHaveLength(5);
  expect(Math.max(...results)).toBeGreaterThan(880);
  await RateLimitModel.updateOne({ key }, { expiresAt: new Date(0) });
  expect(await takeAttempt(key, 900000)).toBe(0);
});

test("experience updates reject stale versions and allow clearing the section", async () => {
  const { readExperience, saveExperience } = await import("@/lib/experience");
  const first = await readExperience();
  const entries = [{organization:"Linguistics Island",role:"Software Engineer",start:"2025-05",end:null}];
  expect(await saveExperience({...first,entries})).toBe(true);
  expect(await saveExperience(first)).toBe(false);
  expect(await readExperience()).toEqual({version:1,entries});
  expect(await saveExperience({version:1,entries:[]})).toBe(true);
  expect(await readExperience()).toEqual({version:2,entries:[]});
});
