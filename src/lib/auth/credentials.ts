import "server-only";
import { createHmac } from "node:crypto";
import { compare, truncates } from "bcryptjs";
import { z } from "zod";
import { hashVisitor } from "@/lib/contact/protection";
import { readServerEnv } from "@/lib/env/server";
import { takeAttempt } from "@/lib/rate-limit";

const login = z.object({
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(72).refine(value => !truncates(value)),
});

export async function authorize(input: unknown, headers: Headers) {
  const env = readServerEnv(process.env);
  const parsed = login.safeParse(input);
  if (env.ENABLE_AUTH !== "true" || !parsed.success) return null;
  const { email, password } = parsed.data;
  const visitor = hashVisitor(headers, env.IP_HASH_SALT!);
  const key = createHmac("sha256", env.IP_HASH_SALT!).update(visitor + ":" + email).digest("hex");
  try {
    if (await takeAttempt("login:" + key, 15 * 60_000)) return null;
    const matches = await compare(password, env.ADMIN_PASSWORD_HASH!);
    if (matches && email === env.ADMIN_EMAIL!.toLowerCase()) return { id: "admin", email };
  } catch {
    // Fail closed without including request data in logs.
  }
  return null;
}
