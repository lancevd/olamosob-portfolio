import "server-only";
import { cacheTag } from "next/cache";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { resume, type ResumeInfo } from "@/lib/resume";
import { storage } from "./r2";

const Key = "resume/" + resume.downloadName;
const owner = "olamosob-portfolio";
const disposition = 'attachment; filename="' + resume.downloadName + '"';

function missing(error: unknown) {
  return (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode === 404;
}

export async function currentResume(): Promise<ResumeInfo | null> {
  if (process.env.ENABLE_STORAGE !== "true") return null;
  const { client, Bucket } = storage();
  try {
    const file = await client.send(new HeadObjectCommand({ Bucket, Key }));
    if (file.Metadata?.owner !== owner || !file.ETag || !file.ContentLength || !file.LastModified) {
      throw new Error("Unmanaged résumé object");
    }
    return { version: file.ETag, size: file.ContentLength, modified: file.LastModified.toISOString() };
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

export async function hasResume() {
  "use cache";
  cacheTag("resume");
  return !!await currentResume();
}

export async function replaceResume(bytes: Uint8Array, version: string | null) {
  const { client, Bucket } = storage();
  await client.send(new PutObjectCommand({
    Bucket, Key, Body: bytes, Metadata: { owner },
    ContentType: "application/pdf", ContentDisposition: disposition, CacheControl: "no-store",
    ...(version ? { IfMatch: version } : { IfNoneMatch: "*" }),
  }));
}

export async function removeResume() {
  const { client, Bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket, Key }));
}

export async function downloadResume() {
  if (process.env.ENABLE_STORAGE !== "true") return null;
  const { client, Bucket } = storage();
  try {
    const file = await client.send(new GetObjectCommand({ Bucket, Key }));
    if (file.Metadata?.owner !== owner || !file.Body || file.ContentType !== "application/pdf") {
      await file.Body?.transformToWebStream().cancel();
      return null;
    }
    return new Response(file.Body.transformToWebStream(), { headers: {
      "Content-Type": "application/pdf", "Content-Disposition": disposition,
      "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}
