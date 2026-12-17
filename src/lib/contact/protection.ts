import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

const sign = (key: string, data: string) => createHmac("sha256", key).update(data).digest("hex");

export function hashVisitor(headers: Headers, salt: string) {
  // Vercel owns this header. Other deployments share one bucket until a trusted proxy is configured.
  const ip = process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for")?.trim() : null;
  const address = ip && isIP(ip) ? ip : "local";
  return sign(salt, "contact:ip:" + address);
}

export function issueTicket(hash: string, salt: string) {
  const value = Date.now() + "." + randomBytes(16).toString("hex");
  return value + "." + sign(salt, "contact:ticket:" + hash + ":" + value);
}

export function checkTicket(ticket: string, hash: string, salt: string) {
  const match = /^(\d{13})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(ticket);
  if (!match) return "expired";
  const [, issued, nonce, mac] = match;
  const expected = sign(salt, "contact:ticket:" + hash + ":" + issued + "." + nonce);
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return "expired";
  const age = Date.now() - Number(issued);
  if (age < 0 || age > 3600000) return "expired";
  return age < 3000 ? "early" : "ok";
}

export async function verifyChallenge(secret: string, token: string) {
  if (!token) return false;
  const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("Verification unavailable");
  const body = await result.json();
  return body.success === true && body.action === "contact";
}
