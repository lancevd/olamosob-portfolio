import { expect, test } from "vitest";
import { readServerEnv } from "@/lib/env/server";
import { publicSchema } from "@/lib/env/public";

test("blank example values do not require external services", () => {
  expect(readServerEnv({ MONGODB_URI: "", ENABLE_CONTACT: "false" }).MONGODB_URI).toBeUndefined();
});

test.each([
  ["DATABASE", "MONGODB_URI"],
  ["CONTACT", "RESEND_API_KEY"],
  ["AUTH", "ADMIN_PASSWORD_HASH"],
  ["STORAGE", "R2_BUCKET"],
  ["TURNSTILE", "TURNSTILE_SECRET_KEY"],
])("rejects incomplete %s settings at startup", (feature, key) => {
  expect(() => readServerEnv({ ["ENABLE_" + feature]: "true" })).toThrow(key);
});

test("accepts configured database access", () => {
  const uri = "mongodb+srv://example.test/portfolio";
  expect(readServerEnv({ ENABLE_DATABASE: "true", MONGODB_URI: uri }).MONGODB_URI).toBe(uri);
});

test("server validation errors contain keys only", () => {
  expect(() => readServerEnv({ MONGODB_URI: "sensitive" }))
    .toThrow(/^Missing or invalid server settings: MONGODB_URI$/);
});

test("public schema strips secrets and rejects unsafe URLs", () => {
  expect(publicSchema.parse({ AUTH_SECRET: "private" })).toEqual({});
  expect(publicSchema.safeParse({ NEXT_PUBLIC_SITE_URL: "javascript:void(0)" }).success).toBe(false);
});
