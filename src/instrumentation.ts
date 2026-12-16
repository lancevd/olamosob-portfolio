import { readPublicEnv } from "@/lib/env/public";
import { readServerEnv } from "@/lib/env/server";

export function register() {
  readPublicEnv();
  readServerEnv(process.env);
}
