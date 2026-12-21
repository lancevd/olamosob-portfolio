import { validateLaunch } from "@/lib/env/launch";

export function register() {
  validateLaunch(process.env);
}
