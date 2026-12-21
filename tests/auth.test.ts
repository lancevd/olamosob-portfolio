import { expect, test, vi, beforeEach } from "vitest";
import { hash } from "bcryptjs";
import { authorize } from "@/lib/auth/credentials";
import { guardMutation } from "@/lib/auth/guard";
import { GET } from "@/app/api/admin/overview/route";

const { auth, takeAttempt } = vi.hoisted(() => ({ auth: vi.fn(), takeAttempt: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/rate-limit", () => ({ takeAttempt }));
vi.mock("next/server", () => ({ connection: async () => {} }));

const email = "admin@example.org";
const password = "isolated-test-only";
const origin = "https://example.org";
const headers = new Headers();
beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubEnv("ENABLE_AUTH", "true");
  vi.stubEnv("ADMIN_EMAIL", email);
  vi.stubEnv("AUTH_SECRET", "a".repeat(40));
  vi.stubEnv("ADMIN_PASSWORD_HASH", await hash(password, 4));
  vi.stubEnv("IP_HASH_SALT", "test");
  vi.stubEnv("MONGODB_URI", "mongodb://localhost/portfolio_test");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin);
  takeAttempt.mockResolvedValue(0);
  auth.mockResolvedValue(null);
});

test("credentials normalize email and hide failures", async () => {
  expect(await authorize({ email: email.toUpperCase(), password }, headers)).toEqual({ email, id: "admin" });
  expect(await authorize({ email, password: "wrong" }, headers)).toBeNull();
  expect(await authorize({ email: "other@example.org", password }, headers)).toBeNull();
  expect(await authorize({ email, password: "🔐".repeat(20) }, headers)).toBeNull();
  const [first, second, third] = takeAttempt.mock.calls;
  expect(first).toEqual([expect.stringMatching(/^login:[a-f0-9]{64}$/), 900000]);
  expect(second).toEqual(first);
  expect(third).not.toEqual(first);
  takeAttempt.mockResolvedValue(30);
  expect(await authorize({ email, password }, headers)).toBeNull();
  takeAttempt.mockRejectedValue(new Error());
  expect(await authorize({ email, password }, headers)).toBeNull();
});

test("direct handler and mutation checks reject missing and stale sessions", async () => {
  const request = (site: string, type: string) => new Request(origin, {
    method: "POST", headers: { origin: site, "content-type": type },
  });
  const valid = request(origin, "application/json; charset=utf-8");
  const response = await GET();
  expect(response.status).toBe(401);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect((await guardMutation(valid))?.status).toBe(401);
  auth.mockResolvedValue({ user: { email: "other@example.org" } });
  expect((await GET()).status).toBe(401);
  auth.mockResolvedValue({ user: { email } });
  expect((await guardMutation(request("https://other.example.org", "application/json")))?.status).toBe(403);
  expect((await guardMutation(request(origin, "text/plain")))?.status).toBe(415);
  expect(await guardMutation(valid)).toBeNull();
  vi.stubEnv("ENABLE_AUTH", "false");
  expect((await GET()).status).toBe(401);
});

test("production accepts only the resolved Vercel project origin for dashboard writes", async () => {
  vi.stubEnv("ADMIN_ORIGIN", "");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "portfolio.vercel.app");
  auth.mockResolvedValue({ user: { email } });
  const request = (origin: string) => new Request("https://portfolio.vercel.app/api/admin/projects", {
    method: "POST", headers: { origin, "content-type": "application/json" },
  });
  expect(await guardMutation(request("https://portfolio.vercel.app"))).toBeNull();
  expect((await guardMutation(request("https://other.vercel.app")))?.status).toBe(403);
});
