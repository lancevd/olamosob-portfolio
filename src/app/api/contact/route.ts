import { connection } from "next/server";
import { readServerEnv } from "@/lib/env/server";
import { submissionSchema } from "@/schemas/contact";
import { checkTicket, hashVisitor, issueTicket, verifyChallenge } from "@/lib/contact/protection";
import { saveToInbox, takeSlot } from "@/lib/contact/store";

function reply(status: number, body: object, retry?: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retry) headers.set("Retry-After", String(retry));
  return Response.json(body, { status, headers });
}

function settings() {
  const env = readServerEnv(process.env);
  if (env.ENABLE_CONTACT !== "true") return null;
  return {
    salt: env.IP_HASH_SALT!,
    turnstile: env.ENABLE_TURNSTILE === "true" ?
      { secret: env.TURNSTILE_SECRET_KEY!, siteKey: env.TURNSTILE_SITE_KEY! } : null,
  };
}

export async function GET(request: Request) {
  await connection();
  const config = settings();
  if (!config) return reply(200, { enabled: false });
  const hash = hashVisitor(request.headers, config.salt);
  return reply(200, {
    enabled: true,
    ticket: issueTicket(hash, config.salt),
    siteKey: config.turnstile?.siteKey,
  });
}

async function payload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let length = 0;
  let text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 65536) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function POST(request: Request) {
  const config = settings();
  if (!config) return reply(503, { error: "unavailable" });
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply(415, { error: "json_required" });
  }
  const parsed = submissionSchema.safeParse(await payload(request).catch(() => null));
  if (!parsed.success) return reply(400, { error: "invalid" });

  const hash = hashVisitor(request.headers, config.salt);
  const timing = checkTicket(parsed.data.ticket, hash, config.salt);
  if (timing === "early") return reply(400, { error: timing }, 3);
  if (timing !== "ok") return reply(400, { error: timing });

  try {
    if (config.turnstile && !await verifyChallenge(config.turnstile.secret, parsed.data.challenge ?? "")) {
      return reply(403, { error: "challenge" });
    }
    const retry = await takeSlot(hash);
    if (retry) return reply(429, { error: "limit" }, retry);
    await saveToInbox(parsed.data, hash, request.headers.get("user-agent") ?? "");
    return reply(201, { ok: true });
  } catch {
    return reply(503, { error: "unavailable" });
  }
}
