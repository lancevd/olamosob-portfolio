import type { NextConfig } from "next";

import { validateLaunch } from "./src/lib/env/launch";

validateLaunch(process.env);
const dev = process.env.NODE_ENV === "development";
const media = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL).origin : "";
const analytics = !dev && !!process.env.NEXT_PUBLIC_GA_ID;
const policy = [
  "default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'",
  "script-src 'self' 'unsafe-inline'" + (dev ? " 'unsafe-eval'" : "") + (analytics ? " https://www.googletagmanager.com" : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: " + media + (analytics ? " https://*.google-analytics.com https://*.googletagmanager.com" : ""),
  "connect-src 'self' https://*.r2.cloudflarestorage.com " + media + (dev ? " ws://localhost:* ws://127.0.0.1:*" : "") +
    (analytics ? " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com" : ""),
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "Content-Security-Policy", value: policy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        { key: "X-Frame-Options", value: "DENY" },
      ] },
      ...["/api/:path*", "/dashboard/:path*", "/resume.pdf"].map(source => ({
        source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ];
  },
  poweredByHeader: false,
  images: {
    remotePatterns: process.env.R2_PUBLIC_URL
      ? [new URL(process.env.R2_PUBLIC_URL.replace(/\/$/, "") + "/projects/**")] : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
