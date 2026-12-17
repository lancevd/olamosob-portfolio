import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { GET, POST } from "@/app/api/contact/route";
import { ContactMessageModel } from "@/models/contact-message";
import { RateLimitModel } from "@/models/rate-limit";
import { connectDB } from "@/lib/db";
import { issueTicket, hashVisitor } from "@/lib/contact/protection";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

let mongo: MongoMemoryServer;
const salt = "unit-test-key-only";
const url = "http://localhost/api/contact";
const headers = { "content-type": "application/json", "x-vercel-forwarded-for": "192.0.2.5" };
const fields = { name: "A & B", email: "sender@example.org", message: "<script> 'hello' & test", website: "" };
const external = vi.fn<typeof fetch>();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  vi.stubEnv("MONGODB_URI", mongo.getUri("portfolio_test"));
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("IP_HASH_SALT", salt);
  vi.stubGlobal("fetch", external);
  await connectDB();
}, 600000);

beforeEach(async () => {
  vi.stubEnv("ENABLE_CONTACT", "true");
  vi.stubEnv("ENABLE_TURNSTILE", "false");
  external.mockReset().mockImplementation(async () => Response.json({ id: "test" }));
  await ContactMessageModel.deleteMany({});
  await RateLimitModel.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}, 30000);

function ticket(age = 3500) {
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() - age);
  try { return issueTicket(hashVisitor(new Headers(headers), salt), salt); }
  finally { clock.mockRestore(); }
}

function submit(overrides: Record<string, unknown> = {}, extraHeaders = {}) {
  return POST(new Request(url, {
    method: "POST", headers: { ...headers, ...extraHeaders },
    body: JSON.stringify({ ...fields, ticket: ticket(), ...overrides }),
  }));
}

test("disabled contact never accepts data", async () => {
  vi.stubEnv("ENABLE_CONTACT", "false");
  expect(await (await GET(new Request(url))).json()).toEqual({ enabled: false });
  expect((await submit()).status).toBe(503);
  expect(external).not.toHaveBeenCalled();
});

test("rejects bad input, honeypot, bad content type, too-fast, stale and forged tickets", async () => {
  const response = await GET(new Request(url, { headers }));
  const issued = await response.json();
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect((await submit({ ticket: issued.ticket })).status).toBe(400);
  for (const invalid of [
    { website: "filled" }, { message: " " }, { email: "invalid" }, { name: "" },
    { ticket: ticket(3600001) }, { ticket: "forged" }, { message: "a".repeat(70000) },
  ]) expect((await submit(invalid)).status).toBe(400);
  expect((await submit({}, { "content-type": "text/plain" })).status).toBe(415);
  expect((await submit({}, { "x-vercel-forwarded-for": "192.0.2.6" })).status).toBe(400);
  expect(await RateLimitModel.countDocuments()).toBe(0);
  expect(await ContactMessageModel.countDocuments()).toBe(0);
  expect(external).not.toHaveBeenCalled();
});

test("stores a new dashboard message without mail or raw IP", async () => {
  const response = await submit();
  expect(response.status).toBe(201);
  const record = await ContactMessageModel.findOne({ status: "new" }).lean();
  expect(record).toMatchObject({ name: fields.name, email: fields.email, message: fields.message });
  expect(record?.ipHash).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(record)).not.toContain("192.0.2.5");
  expect(record).not.toHaveProperty("emailNotified");
  expect(record).not.toHaveProperty("website");
  expect(external).not.toHaveBeenCalled();
});

test("five concurrent submissions win, spoofed forwarding does not bypass the cap, expiry resets", async () => {
  const responses = await Promise.all(Array.from({ length: 10 }, (_, i) =>
    submit({}, { "x-forwarded-for": "192.0.2." + i })));
  expect(responses.filter((r) => r.status === 201)).toHaveLength(5);
  expect(responses.filter((r) => r.status === 429)).toHaveLength(5);
  expect(Number(responses.find((r) => r.status === 429)?.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(await RateLimitModel.countDocuments()).toBe(1);
  expect(await ContactMessageModel.countDocuments()).toBe(5);
  await RateLimitModel.updateOne({}, { expiresAt: new Date(0) });
  expect((await submit()).status).toBe(201);
});

test("optional Turnstile fails closed and requires the expected action", async () => {
  vi.stubEnv("ENABLE_TURNSTILE", "true");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
  vi.stubEnv("TURNSTILE_SITE_KEY", "test-public");
  expect((await submit()).status).toBe(403);
  external.mockResolvedValueOnce(Response.json({ success: true, action: "other" }));
  expect((await submit({ challenge: "token" })).status).toBe(403);
  expect(await ContactMessageModel.countDocuments()).toBe(0);
  external.mockResolvedValueOnce(Response.json({ success: true, action: "contact" }));
  expect((await submit({ challenge: "token" })).status).toBe(201);
});

test("a database write failure never returns false success", async () => {
  const write = vi.spyOn(ContactMessageModel, "create").mockRejectedValueOnce(new Error("private"));
  try {
    const result = await submit();
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({ error: "unavailable" });
    expect(external).not.toHaveBeenCalled();
  } finally {
    write.mockRestore();
  }
});
