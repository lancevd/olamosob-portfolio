import "server-only";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import sharp from "sharp";
import { readServerEnv } from "@/lib/env/server";
import { imageTypes, maxBytes, type Upload } from "@/schemas/upload";
import type { Media } from "@/schemas/project";

const owned = /^projects\/\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|webp|avif)$/;

export function storage() {
  const env = readServerEnv(process.env);
  if (env.ENABLE_STORAGE !== "true") throw new Error("Storage unavailable");
  const client = new S3Client({
    endpoint: "https://" + env.R2_ACCOUNT_ID + ".r2.cloudflarestorage.com",
    region: "auto", requestChecksumCalculation: "WHEN_REQUIRED",
    credentials: { accessKeyId: env.R2_ACCESS_KEY_ID!, secretAccessKey: env.R2_SECRET_ACCESS_KEY! },
  });
  return { client, Bucket: env.R2_BUCKET!, base: env.R2_PUBLIC_URL!.replace(/\/$/, "") };
}

export async function presign(input: Upload) {
  const { client, Bucket, base } = storage();
  const key = "projects/" + new Date().getUTCFullYear() + "/" + randomUUID() + "." + imageTypes[input.contentType];
  const command = new PutObjectCommand({
    Bucket, Key: key, ContentType: input.contentType, ContentLength: input.size, IfNoneMatch: "*",
  });
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: 300, signableHeaders: new Set(["content-type", "content-length", "if-none-match"]),
  });
  return { key, publicUrl: base + "/" + key, uploadUrl };
}

export async function verifyObject(media: Media) {
  const { client, Bucket, base } = storage();
  if (!owned.test(media.key) || media.url !== base + "/" + media.key) throw new Error("Invalid key");
  const result = await client.send(new GetObjectCommand({ Bucket, Key: media.key, Range: "bytes=0-" + maxBytes }));
  const bytes = await result.Body?.transformToByteArray();
  if (!bytes?.length || bytes.length > maxBytes) throw new Error("Invalid size");
  const meta = await sharp(bytes, { limitInputPixels: 64_000_000 }).metadata();
  const ext = meta.format === "heif" && meta.compression === "av1" ? "avif" :
    meta.format === "jpeg" ? "jpg" : meta.format;
  const mime = result.ContentType as keyof typeof imageTypes;
  if (!ext || imageTypes[mime] !== ext || !media.key.endsWith("." + ext) ||
      meta.autoOrient.width !== media.width || meta.autoOrient.height !== media.height) {
    throw new Error("Image metadata mismatch");
  }
}

export async function deleteOwned(media: Pick<Media, "key" | "url">) {
  if (!owned.test(media.key)) return;
  const { client, Bucket, base } = storage();
  if (media.url !== base + "/" + media.key) return;
  await client.send(new DeleteObjectCommand({ Bucket, Key: media.key }));
}
