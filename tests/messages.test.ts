import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { GET } from "@/app/api/admin/messages/route";
import { DELETE, PATCH } from "@/app/api/admin/messages/[id]/route";
import { ContactMessageModel } from "@/models/contact-message";
import { messageDetail } from "@/lib/messages/read";
import { inboxUrl, replyUrl } from "@/lib/messages/query";
import { overview } from "@/lib/auth/overview";
import { connectDB } from "@/lib/db";

const auth = vi.hoisted(() => vi.fn());
vi.mock("@/auth", () => ({ auth }));
vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const origin = "https://portfolio.example.org";
const endpoint = origin + "/api/admin/messages";
const list = (query = "") => GET(new Request(endpoint + query));
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const edit = (id: string, body: unknown, method = "PATCH", site = origin, type = "application/json") =>
  (method === "PATCH" ? PATCH : DELETE)(new Request(endpoint + "/" + id, {
    method, body: JSON.stringify(body), headers: { origin: site, "content-type": type },
  }), context(id));

let database: MongoMemoryServer;
let id: string;
beforeAll(async () => {
  database = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  const settings = {
    MONGODB_URI: database.getUri("portfolio_test"), ENABLE_AUTH: "true", ADMIN_ORIGIN: origin,
    ADMIN_EMAIL: "admin@example.org", ADMIN_PASSWORD_HASH: "$2b$12$" + "a".repeat(53),
    AUTH_SECRET: "a".repeat(40), IP_HASH_SALT: "test-only",
  };
  for (const [key, value] of Object.entries(settings)) vi.stubEnv(key, value);
  await connectDB();
  const row = await ContactMessageModel.create({
    name: "Case [One]", email: "one+tag@example.org", message: "A searchable phrase. " + "x".repeat(200),
    ipHash: "a".repeat(64), userAgent: "private client",
  });
  id = String(row._id);
}, 600000);
beforeEach(() => { auth.mockResolvedValue({ user: { email: "admin@example.org" } }); });
afterAll(async () => {
  await mongoose.disconnect();
  await database?.stop();
  vi.unstubAllEnvs();
}, 30000);

test("unauthorized direct reads and writes are denied", async () => {
  auth.mockResolvedValue(null);
  expect((await list()).status).toBe(401);
  expect(await messageDetail(id)).toBeNull();
  expect((await edit(id, { status: "read" })).status).toBe(401);
  expect((await edit(id, {}, "DELETE")).status).toBe(401);
});

test("invalid queries, IDs, status, origin, media type and delete bodies fail closed", async () => {
  for (const query of ["?status=other", "?page=-1", "?status=new&status=read", "?unexpected=1", "?q=" + "a".repeat(121)]) {
    expect((await list(query)).status).toBe(400);
  }
  expect((await edit("invalid", { status: "read" })).status).toBe(400);
  expect((await edit(id, { status: "spam" })).status).toBe(400);
  expect((await edit(id, { status: "read", name: "replace" })).status).toBe(400);
  expect((await edit(id, { all: true }, "DELETE")).status).toBe(400);
  expect((await edit(id, {}, "DELETE", "https://other.example.org")).status).toBe(403);
  expect((await edit(id, {}, "DELETE", origin, "text/plain")).status).toBe(415);
});

test("literal search and details expose only sender and message fields", async () => {
  for (const q of ["[one]", "ONE+TAG", "searchable phrase"]) {
    const result = await list("?status=new&q=" + encodeURIComponent(q));
    expect(result.headers.get("cache-control")).toContain("no-store");
    const data = await result.json();
    expect(data).toMatchObject({ total: 1, unread: 1, messages: [{ id, status: "new" }] });
    expect(data.messages[0].excerpt.length).toBeLessThan(170);
    expect(data.messages[0]).not.toHaveProperty("ipHash");
    expect(data.messages[0]).not.toHaveProperty("userAgent");
  }
  expect((await (await list("?q=.*")).json()).total).toBe(0);
  const detail = await messageDetail(id);
  expect(detail?.row?.message.length).toBeGreaterThan(200);
  expect(detail?.row).not.toHaveProperty("ipHash");
  expect(detail?.row).not.toHaveProperty("userAgent");
  expect(detail?.row?.createdAt).toBeInstanceOf(Date);
});

test("changes update filters, overview and unread totals, then delete only the selected record", async () => {
  for (const status of ["read", "new", "archived", "read"]) {
    expect((await edit(id, { status })).status).toBe(200);
    expect((await (await list("?status=" + status)).json()).total).toBe(1);
    expect((await (await list()).json()).total).toBe(status === "archived" ? 0 : 1);
    const summary = await overview();
    expect(summary?.unread).toBe(status === "new" ? 1 : 0);
    expect(summary?.recent.length).toBe(status === "archived" ? 0 : 1);
  }
  expect((await edit(id, {}, "DELETE")).status).toBe(200);
  expect((await edit(id, {}, "DELETE")).status).toBe(404);
  expect((await messageDetail(id))?.row).toBeNull();
  expect((await (await list()).json()).total).toBe(0);
});

test("reply addresses and inbox searches cannot inject mail headers or parameters", () => {
  expect(replyUrl("one+tag@example.org")).toBe("mailto:one%2Btag@example.org?subject=Re%3A%20Your%20portfolio%20inquiry");
  expect(replyUrl("person@example.org\r\nBcc: other@example.org")).toBeNull();
  expect(replyUrl("person@example.org?cc=other@example.org")).toBeNull();
  expect(inboxUrl({ q: "a&status=read", status: "new" })).toBe("/dashboard/messages?q=a%26status%3Dread&status=new");
});

test("pagination keeps results distinct, counts all unread and clamps past the last page", async () => {
  await ContactMessageModel.insertMany(Array.from({ length: 21 }, (_, i) => ({
    name: "Page check " + i, email: "page@example.org", message: "Pagination",
    status: "new", ipHash: "b".repeat(64),
  })));
  const first = await (await list("?status=new&page=1")).json();
  const last = await (await list("?status=new&page=99")).json();
  expect(first).toMatchObject({ page: 1, pages: 2, total: 21, unread: 21 });
  expect(first.messages).toHaveLength(20);
  expect(last).toMatchObject({ page: 2, pages: 2, total: 21, unread: 21 });
  expect(last.messages).toHaveLength(1);
  expect(first.messages).not.toContainEqual(last.messages[0]);
});
