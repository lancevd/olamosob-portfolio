import { readPublicEnv } from "./public";
import { readServerEnv } from "./server";

export function validateLaunch(source: NodeJS.ProcessEnv) {
  const { NEXT_PUBLIC_SITE_URL: site } = readPublicEnv(source);
  const env = readServerEnv(source);
  if (source.VERCEL_ENV !== "production" && source.VERIFY_LAUNCH !== "true") return;
  if (!site?.startsWith("https://")) throw new Error("Set NEXT_PUBLIC_SITE_URL to the HTTPS production origin or enable Vercel system environment variables");
  if (env.ADMIN_ORIGIN && env.ADMIN_ORIGIN !== site) throw new Error("Production ADMIN_ORIGIN must match the resolved production origin");
  // A public build can run without dashboard access, contact writes or R2.
  // readServerEnv still validates every integration explicitly switched on.
  if (source.VERIFY_LAUNCH === "true") {
    const missing = (["ENABLE_AUTH", "ENABLE_CONTACT", "ENABLE_STORAGE"] as const)
      .filter(key => env[key] !== "true");
    if (missing.length) throw new Error("Full launch requires true for: " + missing.join(", "));
  }
  if (env.R2_PUBLIC_URL && !env.R2_PUBLIC_URL.startsWith("https://")) throw new Error("Set HTTPS R2_PUBLIC_URL");
  if (env.ENABLE_TURNSTILE === "true") throw new Error("Turnstile is not integrated");
}
