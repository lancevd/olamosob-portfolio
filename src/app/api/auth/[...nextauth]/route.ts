import { handlers } from "@/auth";
import type { NextRequest } from "next/server";

function endpoint(method: "GET" | "POST") {
  return async (request: NextRequest) => {
    if (process.env.ENABLE_AUTH !== "true") return new Response(null, { status: 404 });
    return handlers[method](request);
  };
}

export const GET = endpoint("GET");
export const POST = endpoint("POST");
