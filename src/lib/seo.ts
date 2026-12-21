import type { Metadata } from "next";
import { site } from "@/content/site";
import { readPublicEnv } from "./env/public";

export const seoFeatures = { jsonLd: false, llmsTxt: false, dynamicOg: false } as const;
export const origin = readPublicEnv().NEXT_PUBLIC_SITE_URL;
export const indexable = !!origin && process.env.VERCEL_ENV !== "preview" && process.env.NODE_ENV === "production";

export function pageMeta(path: string, label: string, description: string): Metadata {
  const title = path === "/" ? site.name + " | " + label : label + " | " + site.name;
  const url = origin ? new URL(path, origin).href : undefined;
  const images = origin ? [{ url: new URL("/share.png", origin).href, width: 1200, height: 630,
    alt: site.name + " · " + site.title }] : [];
  return {
    title, description,
    ...(!indexable && { robots: { index: false, follow: false } }),
    ...(url && { alternates: { canonical: url },
      openGraph: { type: "website", locale: "en_NG", siteName: site.name, title, description, url, images },
      twitter: { card: "summary_large_image", title, description, images } }),
  };
}
