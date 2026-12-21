import type { Media } from "@/schemas/project";

// Isolated previews use the same captures as R2 without a storage dependency.
const screenshots = new Set(["tenurepage", "kingdrumz-empire", "eval-hive", "nimmart", "healthforce24"]);

export function displayCover(slug: string, media: Media): Media {
  return screenshots.has(slug) && media.key === "concept/" + slug ? {
    key: "capture/" + slug, url: "/covers/" + slug + ".webp", width: 1440, height: 900,
    alt: media.alt.replace("concept illustration", "homepage"),
  } : media;
}
