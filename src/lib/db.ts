import "server-only";
import mongoose from "mongoose";
import { readServerEnv } from "@/lib/env/server";

declare global {
  var portfolioConnection: Promise<typeof mongoose> | undefined;
}

export function connectDB() {
  if (mongoose.connection.readyState === 0) globalThis.portfolioConnection = undefined;
  if (!globalThis.portfolioConnection) {
    const { MONGODB_URI } = readServerEnv(process.env);
    if (!MONGODB_URI) throw new Error("MONGODB_URI is required for database access");
    globalThis.portfolioConnection = mongoose.connect(MONGODB_URI, {
      // Respect explicit URI paths for isolated previews and tests.
      dbName: new URL(MONGODB_URI).pathname.slice(1) ? undefined : "portfolio",
      maxPoolSize: 5,
      autoIndex: process.env.NODE_ENV !== "production",
      autoCreate: process.env.NODE_ENV !== "production",
      serverSelectionTimeoutMS: 10000,
    }).catch(() => {
      globalThis.portfolioConnection = undefined;
      throw new Error("Portfolio database connection failed");
    });
  }
  return globalThis.portfolioConnection;
}
