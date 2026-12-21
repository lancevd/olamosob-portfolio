import { expect, test } from "vitest";
import { validateLaunch } from "@/lib/env/launch";
import { publicSchema, readPublicEnv } from "@/lib/env/public";

test("production requires a trusted HTTPS site even with integrations disabled", () => {
  expect(() => validateLaunch({ NODE_ENV: "development" })).not.toThrow();
  const production = { NODE_ENV: "production", VERCEL_ENV: "production" } as const;
  expect(() => validateLaunch(production)).toThrow("NEXT_PUBLIC_SITE_URL");
  const configured = { ...production, NEXT_PUBLIC_SITE_URL: "https://portfolio.example.org" };
  expect(() => validateLaunch(configured)).not.toThrow();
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
  expect(() => validateLaunch(source)).not.toThrow();
  expect(readPublicEnv({ ...source, NEXT_PUBLIC_SITE_URL: "https://example.org/" }).NEXT_PUBLIC_SITE_URL).toBe("https://example.org");
  expect(readPublicEnv({ ...source, VERCEL_ENV: "preview" }).NEXT_PUBLIC_SITE_URL).toBeUndefined();
  expect(readPublicEnv({ ...source, VERCEL_PROJECT_PRODUCTION_URL: undefined }).NEXT_PUBLIC_SITE_URL).toBeUndefined();
  expect(() => validateLaunch({ ...source, NEXT_PUBLIC_SITE_URL: "http://example.org" })).toThrow("NEXT_PUBLIC_SITE_URL");
  expect(() => readPublicEnv({ ...source, VERCEL_PROJECT_PRODUCTION_URL: "example.org/path" })).toThrow();
});

test("production keeps disabled integrations optional and validates enabled ones", () => {
  const production = { NODE_ENV: "production", VERCEL_ENV: "production",
    VERCEL_PROJECT_PRODUCTION_URL: "example.org" } as const;
  expect(() => validateLaunch({ ...production, ENABLE_AUTH: "false", ENABLE_CONTACT: "false", ENABLE_STORAGE: "false" })).not.toThrow();
  expect(() => validateLaunch({ ...production, ENABLE_AUTH: "true" })).toThrow("AUTH_SECRET");
  expect(() => validateLaunch({ ...production, ENABLE_CONTACT: "true" })).toThrow("IP_HASH_SALT");
  expect(() => validateLaunch({ ...production, ENABLE_STORAGE: "true" })).toThrow("R2_BUCKET");
  expect(() => validateLaunch({ ...production, R2_PUBLIC_URL: "http://assets.example.org" })).toThrow("HTTPS");
  expect(() => validateLaunch({ ...production, VERIFY_LAUNCH: "true" }))
    .toThrow("ENABLE_AUTH, ENABLE_CONTACT, ENABLE_STORAGE");
});
