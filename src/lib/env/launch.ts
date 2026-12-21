import { readPublicEnv } from "./public";
import { readServerEnv } from "./server";

export function validateLaunch(source: NodeJS.ProcessEnv) {
  const { NEXT_PUBLIC_SITE_URL: site } = readPublicEnv(source);
  const env = readServerEnv(source);
  if (source.VERCEL_ENV !== "production" && source.VERIFY_LAUNCH !== "true") return;
  if (!site?.startsWith("https://")) throw new Error("Set NEXT_PUBLIC_SITE_URL to the HTTPS production origin or enable Vercel system environment variables");
  if (env.ADMIN_ORIGIN && env.ADMIN_ORIGIN !== site) throw new Error("Production ADMIN_ORIGIN must match the resolved production origin");
  for (const key of ["ENABLE_AUTH", "ENABLE_CONTACT", "ENABLE_STORAGE"] as const) {
    if (env[key] !== "true") throw new Error("Enable " + key + " before launch");
  }
  if (!env.R2_PUBLIC_URL?.startsWith("https://")) throw new Error("Set HTTPS R2_PUBLIC_URL");
  if (env.ENABLE_TURNSTILE === "true") throw new Error("Turnstile is not integrated");
}
