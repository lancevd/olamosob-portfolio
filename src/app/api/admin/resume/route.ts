import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { guardMutation } from "@/lib/auth/guard";
import { privateHeaders } from "@/lib/auth/access";
import { resume } from "@/lib/resume";
import { currentResume, removeResume, replaceResume } from "@/lib/storage/resume";

const version = z.string().min(1).max(128);
const maxEncoded = 4 * Math.ceil(resume.maxBytes / 3);
const upload = z.object({ version: version.nullable(), pdf: z.string().max(maxEncoded).base64() }).strict();
const removal = z.object({ version }).strict();
const reply = (status: number, error?: string) => Response.json(error ? { error } : { ok: true },
  { status, headers: privateHeaders });

async function payload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxEncoded + 256) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function change(request: Request, deleting: boolean) {
  const denied = await guardMutation(request);
  if (denied) return denied;
  if (process.env.ENABLE_STORAGE !== "true") return reply(503, "Storage is disabled.");
  const data = (deleting ? removal : upload).safeParse(await payload(request).catch(() => null));
  if (!data.success) return reply(400, "Select a PDF up to 3 MB.");
  const conflict = () => reply(409, "The résumé has changed. Reload this page and try again.");
  try {
    const previous = await currentResume();
    if ((previous?.version ?? null) !== data.data.version) return conflict();
    if ("pdf" in data.data) {
      const bytes = Buffer.from(data.data.pdf, "base64");
      const invalid = () => reply(400, "Choose a valid, unencrypted PDF with at least one page.");
      if (bytes.length > resume.maxBytes || !bytes.subarray(0,5).equals(Buffer.from("%PDF-")) ||
          !bytes.subarray(-1024).includes("%%EOF")) return invalid();
      const { PDFDocument } = await import("pdf-lib");
      try {
        const document = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
        if (!document.getPageCount()) return invalid();
      } catch { return invalid(); }
      await replaceResume(bytes, data.data.version);
    } else {
      if (!previous) return conflict();
      await removeResume();
    }
    revalidateTag("resume", { expire: 0 });
    revalidatePath("/(site)", "layout");
    return reply(200);
  } catch (error) {
    if ((error as { name?: string }).name === "PreconditionFailed") return conflict();
    return reply(503, "Could not update the résumé. Check storage and retry.");
  }
}

export const PUT = (request: Request) => change(request, false);
export const DELETE = (request: Request) => change(request, true);
