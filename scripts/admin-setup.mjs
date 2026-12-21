import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hash, truncates } from "bcryptjs";

if (!process.stdin.isTTY)
  throw new Error("Run setup in an interactive terminal.");
const file = ".env.local";
const original = existsSync(file) ? readFileSync(file, "utf8") : "";
const hidden = new Writable({
  write(_chunk, _encoding, done) {
    done();
  },
});
const prompt = createInterface({
  input: process.stdin,
  output: hidden,
  terminal: true,
});
prompt.on("SIGINT", () => process.exit(1));
async function read(label, last = false) {
  process.stdout.write(label);
  const answer = await new Promise((resolve) =>
    prompt.question("", (value) => {
      if (last) prompt.close();
      resolve(value);
    }),
  );
  console.log();
  return answer;
}
// Secure,Admin#PASS
try {
  console.log(
    "Set the password for olamosob@gmail.com. This replaces local admin credentials and signs out existing sessions.",
  );
  const password = await read(
    "New password (hidden, 15+ characters, max 72 bytes): ",
  );
  if (password.length < 15 || truncates(password))
    throw new Error("Password length outside allowed range.");
  if (password !== (await read("Confirm password (hidden): ", true)))
    throw new Error("Passwords do not match.");
  const settings = {
    ADMIN_EMAIL: "olamosob@gmail.com",
    ADMIN_PASSWORD_HASH: (await hash(password, 12)).replaceAll("$", "\\$"),
    AUTH_SECRET: randomBytes(48).toString("hex"),
    ENABLE_AUTH: "true",
  };
  let updated = original;
  for (const [key, value] of Object.entries(settings)) {
    const pattern = new RegExp("^\\s*(?:export +)?" + key + "\\s*=.*$", "gm");
    const line = key + "=" + value;
    updated = pattern.test(updated)
      ? updated.replace(pattern, () => line)
      : updated.trimEnd() + "\n" + line + "\n";
  }
  if ((existsSync(file) ? readFileSync(file, "utf8") : "") !== original)
    throw new Error("Settings changed. Retry setup.");
  const temp = file + "." + randomBytes(8).toString("hex") + ".local";
  writeFileSync(temp, updated, { mode: 0o600, flag: "wx" });
  renameSync(temp, file);
  console.log("Admin enabled. Restart Next.js and visit /dashboard/login.");
} finally {
  if (!prompt.closed) prompt.close();
}
