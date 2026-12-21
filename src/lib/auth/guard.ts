import "server-only";
import { redirect } from "next/navigation";
import { readPublicEnv } from "@/lib/env/public";
import { auth } from "@/auth";
import { denied, isAdmin } from "./access";

export async function hasSession() {
  return process.env.ENABLE_AUTH === "true" && isAdmin((await auth())?.user?.email);
}

export async function requireAdmin() {
  if (!await hasSession()) redirect("/dashboard/login");
}

export async function guardMutation(request: Request) {
  if (!await hasSession()) return denied();
  const origin = request.headers.get("origin");
  const site = process.env.ADMIN_ORIGIN || readPublicEnv().NEXT_PUBLIC_SITE_URL;
  const trusted = site ? new URL(site).origin : process.env.NODE_ENV === "development"
    ? "http://localhost:3000" : undefined;
  if (!trusted || origin !== trusted) return denied(403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return denied(415);
  }
  return null;
}
