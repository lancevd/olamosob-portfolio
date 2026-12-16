import mongoose from "mongoose";
import { seedDevelopment } from "./development-projects";

async function run() {
  try {
    const inserted = await seedDevelopment();
    console.log("Development projects inserted:", inserted);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch(() => {
  console.error("Seed failed. Check non-production MONGODB_URI, database name (portfolio_dev or portfolio_test), connectivity and indexes.");
  process.exitCode = 1;
});
