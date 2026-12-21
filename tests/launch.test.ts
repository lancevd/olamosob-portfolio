import { afterEach, expect, test, vi } from "vitest";
import { validateLaunch } from "@/lib/env/launch";
import { publicSchema } from "@/lib/env/public";

afterEach(() => vi.unstubAllEnvs());

test("local development can omit credentials, production cannot", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  expect(() => validateLaunch({ NODE_ENV: "development" })).not.toThrow();
  const production = { NODE_ENV: "production", VERCEL_ENV: "production" } as const;
  expect(() => validateLaunch(production)).toThrow("NEXT_PUBLIC_SITE_URL");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://portfolio.example.org");
  expect(() => validateLaunch(production)).toThrow("ENABLE_AUTH");
  expect(() => validateLaunch({ ...production, ADMIN_ORIGIN: "https://elsewhere.example.org" })).toThrow("ADMIN_ORIGIN");
});

test("reject paths, credentials and script characters in public configuration", () => {
  for (const value of ["https://example.org/path", "https://user@example.org", "https://example.org?tracking=1"]) {
    expect(publicSchema.safeParse({ NEXT_PUBLIC_SITE_URL: value }).success).toBe(false);
  }
  expect(publicSchema.safeParse({ NEXT_PUBLIC_GA_ID: "G-ABC'" }).success).toBe(false);
});
