import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { seedDevelopment, developmentProjects } from "./development-projects";
import { ProjectModel } from "../src/models/project";

async function preview() {
  const mongo = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  try {
    process.env.MONGODB_URI = mongo.getUri("portfolio_dev");
    await seedDevelopment();
    await ProjectModel.create({ ...developmentProjects()[0], slug: "private-preview", status: "draft" });
    await mongoose.disconnect();
    const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
    const args = process.argv.slice(2);
    const child = spawn(process.execPath, [next, "dev", "--hostname", "localhost", ...args], {
      stdio: "inherit",
      // Never deliver real mail or accept visitor messages in a disposable preview.
      env: { ...process.env, ENABLE_CONTACT: "false", ENABLE_TURNSTILE: "false" },
    });
    process.once("SIGINT", () => child.kill());
    process.once("SIGTERM", () => child.kill());
    process.exitCode = await new Promise<number>((resolve, reject) => {
      child.once("error", reject);
      child.once("exit", (code) => resolve(code ?? 0));
    });
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
}

preview().catch(() => {
  console.error("Local preview unavailable. Check MongoDB binary access and available ports.");
  process.exitCode = 1;
});
