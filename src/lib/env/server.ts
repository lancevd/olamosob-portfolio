import { z } from "zod";

const required = z.string().trim().min(1);
const flag = z.enum(["true", "false"]).optional();
const serverSchema = z.object({
  ENABLE_DATABASE: flag,
  ENABLE_CONTACT: flag,
  ENABLE_AUTH: flag,
  ENABLE_STORAGE: flag,
  ENABLE_TURNSTILE: flag,
  MONGODB_URI: z.url({ protocol: /^mongodb(\+srv)?$/ }).optional(),
  IP_HASH_SALT: required.optional(),
  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD_HASH: z.string().regex(/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/).optional(),
  AUTH_SECRET: required.optional(),
  RESEND_API_KEY: required.optional(),
  EMAIL_FROM: z.email().optional(),
  CONTACT_TO_EMAIL: z.email().optional(),
  R2_ACCOUNT_ID: required.optional(),
  R2_ACCESS_KEY_ID: required.optional(),
  R2_SECRET_ACCESS_KEY: required.optional(),
  R2_BUCKET: required.optional(),
  R2_PUBLIC_URL: z.httpUrl().optional(),
  TURNSTILE_SECRET_KEY: required.optional(),
}).superRefine((env, ctx) => {
  function requireKeys(...keys: (keyof typeof env)[]) {
    for (const key of keys) {
      if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: "Required" });
    }
  }

  const contact = env.ENABLE_CONTACT === "true";
  const auth = env.ENABLE_AUTH === "true";
  if (env.ENABLE_DATABASE === "true" || contact || auth) requireKeys("MONGODB_URI");
  if (contact || auth) requireKeys("IP_HASH_SALT");
  if (contact) requireKeys("RESEND_API_KEY", "EMAIL_FROM", "CONTACT_TO_EMAIL");
  if (auth) requireKeys("ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "AUTH_SECRET");
  if (env.ENABLE_STORAGE === "true") {
    requireKeys("R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL");
  }
  if (env.ENABLE_TURNSTILE === "true") requireKeys("TURNSTILE_SECRET_KEY");
});

export function readServerEnv(source: Record<string, string | undefined>) {
  const values = Object.fromEntries(
    Object.keys(serverSchema.shape).map((key) => [key, source[key] || undefined]),
  );
  const result = serverSchema.safeParse(values);
  if (!result.success) {
    const keys = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error("Missing or invalid server settings: " + keys.join(", "));
  }
  return result.data;
}
