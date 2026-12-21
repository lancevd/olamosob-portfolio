import { expect, test } from "vitest";
import { validateLaunch } from "@/lib/env/launch";
import { publicSchema, readPublicEnv } from "@/lib/env/public";

test("local development can omit credentials, production cannot", () => {
  expect(() => validateLaunch({ NODE_ENV: "development" })).not.toThrow();
  const production = { NODE_ENV: "production", VERCEL_ENV: "production" } as const;
  expect(() => validateLaunch(production)).toThrow("NEXT_PUBLIC_SITE_URL");
  const configured = { ...production, NEXT_PUBLIC_SITE_URL: "https://portfolio.example.org" };
  expect(() => validateLaunch(configured)).toThrow("ENABLE_AUTH");
  expect(() => validateLaunch({ ...configured, ADMIN_ORIGIN: "https://elsewhere.example.org" })).toThrow("ADMIN_ORIGIN");
});

test("reject paths, credentials and script characters in public configuration", () => {
  for (const value of ["https://example.org/path", "https://user@example.org", "https://example.org?tracking=1"]) {
    expect(publicSchema.safeParse({ NEXT_PUBLIC_SITE_URL: value }).success).toBe(false);
  }
  expect(publicSchema.safeParse({ NEXT_PUBLIC_GA_ID: "G-ABC'" }).success).toBe(false);
});

test("production uses the stable Vercel domain and preserves explicit overrides", () => {
  const source = { NODE_ENV: "production", VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "portfolio.vercel.app",
    VERCEL_URL: "one-build.vercel.app", NEXT_PUBLIC_SITE_URL: "" } as const;
  expect(readPublicEnv(source).NEXT_PUBLIC_SITE_URL).toBe("https://portfolio.vercel.app");
  expect(() => validateLaunch(source)).toThrow("ENABLE_AUTH");
  expect(readPublicEnv({ ...source, NEXT_PUBLIC_SITE_URL: "https://example.org/" }).NEXT_PUBLIC_SITE_URL).toBe("https://example.org");
  expect(readPublicEnv({ ...source, VERCEL_ENV: "preview" }).NEXT_PUBLIC_SITE_URL).toBeUndefined();
  expect(readPublicEnv({ ...source, VERCEL_PROJECT_PRODUCTION_URL: undefined }).NEXT_PUBLIC_SITE_URL).toBeUndefined();
  expect(() => validateLaunch({ ...source, NEXT_PUBLIC_SITE_URL: "http://example.org" })).toThrow("NEXT_PUBLIC_SITE_URL");
  expect(() => readPublicEnv({ ...source, VERCEL_PROJECT_PRODUCTION_URL: "example.org/path" })).toThrow();
});
