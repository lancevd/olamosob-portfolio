import type { MetadataRoute } from "next";
import { indexable, origin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/", "/resume.pdf"] },
    sitemap: origin + "/sitemap.xml",
  };
}
