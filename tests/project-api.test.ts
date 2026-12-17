import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { mutate, readProjects } from "@/lib/projects/handlers";
import { getPublishedProject } from "@/lib/projects/public";
import { revalidatePath, revalidateTag } from "next/cache";
import { POST } from "@/app/api/admin/uploads/presign/route";
import { ownerProjects } from "../scripts/owner-projects";
import { S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { verifyObject } from "@/lib/storage/r2";
import { RateLimitModel } from "@/models/rate-limit";
import { uploadSchema } from "@/schemas/upload";

const session = vi.hoisted(() => vi.fn());
vi.mock("@/auth", () => ({ auth: session }));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), cacheTag: vi.fn() }));

let mongo: MongoMemoryServer;
const origin = "https://portfolio.example.org";
const request = (data: unknown, method = "POST") => new Request(origin, {
  method, headers: { origin, "content-type": "application/json" }, body: JSON.stringify(data),
});
const login = () => session.mockResolvedValue({ user: { email: "admin@example.org" } });
beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  const settings = {
    ENABLE_AUTH: "true", ADMIN_EMAIL: "admin@example.org", ADMIN_PASSWORD_HASH: "$2b$12$" + "a".repeat(53),
    MONGODB_URI: mongo.getUri("portfolio_test"), NEXT_PUBLIC_SITE_URL: origin, AUTH_SECRET: "a".repeat(40),
    IP_HASH_SALT: "test", ENABLE_STORAGE: "true", R2_ACCOUNT_ID: "test", R2_ACCESS_KEY_ID: "test",
    R2_SECRET_ACCESS_KEY: "test", R2_PUBLIC_URL: "https://assets.example.org", R2_BUCKET: "portfolio",
  };
  for (const [key, value] of Object.entries(settings)) vi.stubEnv(key, value);
}, 600000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  vi.unstubAllEnvs();
}, 30000);

test("direct reads, project writes and presign reject absent sessions", async () => {
  session.mockResolvedValue(null);
  expect((await readProjects()).status).toBe(401);
  expect((await mutate(request({}))).status).toBe(401);
  expect((await POST(request({}))).status).toBe(401);
});

test("signing is limited to safe image types, sizes, and unique owned paths", async () => {
  login();
  const file = { filename: "image.png", size: 100, contentType: "image/png" };
  for (const contentType of ["image/png","image/jpeg","image/webp","image/avif"]) {
    expect(uploadSchema.safeParse({ ...file, contentType }).success).toBe(true);
  }
  for (const patch of [{ size: 5242881 }, { size: 0 }, { contentType: "image/svg+xml" }, { filename: "../file" }]) {
    expect((await POST(request({ ...file, ...patch }))).status).toBe(400);
  }
  const first = await (await POST(request(file))).json();
  expect(first.key).toMatch(/^projects\/\d{4}\/[a-f0-9-]+\.png$/);
  expect(new URL(first.uploadUrl).searchParams.get("X-Amz-SignedHeaders")).toContain("content-length");
  expect((await (await POST(request(file))).json()).key).not.toBe(first.key);
  await RateLimitModel.updateOne({ key: "uploads:admin" }, { count: 59 });
  expect((await POST(request(file))).status).toBe(200);
  expect((await POST(request(file))).status).toBe(429);
  const bytes = await sharp({ create: { width: 16, height: 9, channels: 3, background: "blue" } }).png().toBuffer();
  const media = { key: first.key, url: first.publicUrl, width: 16, height: 9, alt: "Test" };
  const mock = vi.spyOn(S3Client.prototype, "send").mockImplementation(async () => ({
    ContentType: "image/png", Body: { transformToByteArray: async () => bytes },
  }));
  try {
    await expect(verifyObject(media)).resolves.toBeUndefined();
    await expect(verifyObject({ ...media, width: 7 })).rejects.toThrow();
    await expect(verifyObject({ ...media, url: origin })).rejects.toThrow();
    const { order, ...base } = ownerProjects()[0];
    const create = async (slug: string) => (await mutate(request({ ...base, cover: media, slug }))).json();
    const one = await create("shared-one");
    const two = await create("shared-two");
    const remove = (id: string) => mutate(request({ revision: 0 }, "DELETE"), id);
    mock.mockClear();
    expect((await remove(one.id)).status).toBe(200);
    expect(mock).not.toHaveBeenCalled();
    expect((await remove(two.id)).status).toBe(200);
    expect(mock).toHaveBeenCalledOnce();
  } finally { mock.mockRestore(); }
}, 30000);

test("draft, conflict, publish, slug changes, reorder, unpublish and delete", async () => {
  login();
  const { order, ...input } = ownerProjects()[0];
  const created = await mutate(request({ title: input.title }));
  expect(created.status).toBe(201);
  const { id, revision } = await created.json();
  expect(await getPublishedProject(input.slug)).toBeNull();
  expect((await mutate(request(input))).status).toBe(409);
  const patch = (data: object) => mutate(request(data, "PATCH"), id);
  expect((await patch({ status: "published", revision })).status).toBe(400);
  expect((await patch({ ...input, revision })).status).toBe(200);
  expect((await getPublishedProject(input.slug))?.publishedAt).toBeInstanceOf(Date);
  expect((await patch({ featured: false, revision })).status).toBe(409);
  const changed = await patch({ slug: "new-slug", revision: revision + 1, featured: false });
  expect(changed.status).toBe(200);
  expect(await getPublishedProject(input.slug)).toBeNull();
  expect((await getPublishedProject("new-slug"))?.featured).toBe(false);
  expect(revalidateTag).toHaveBeenCalledWith("project:" + input.slug, { expire: 0 });
  for (const path of ["/work/new-slug", "/work/" + input.slug, "/", "/work", "/sitemap.xml"]) {
    expect(revalidatePath).toHaveBeenCalledWith(path);
  }
  const other = await (await mutate(request({ title: "Other" }))).json();
  const reorder = (ids: string[]) => mutate(request({ ids }, "PATCH"), "reorder");
  expect((await reorder([id,id])).status).toBe(409);
  expect((await reorder([other.id,id])).status).toBe(200);
  expect((await (await readProjects()).json())[0].id).toBe(other.id);
  expect((await patch({ status: "draft", revision: revision + 2 })).status).toBe(200);
  expect(await getPublishedProject("new-slug")).toBeNull();
  expect((await mutate(request({ revision: revision + 3 }, "DELETE"), id)).status).toBe(200);
  expect((await readProjects(id)).status).toBe(404);
}, 30000);
