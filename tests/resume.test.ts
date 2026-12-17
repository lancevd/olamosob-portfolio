import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { revalidateTag } from "next/cache";
import { DELETE, PUT } from "@/app/api/admin/resume/route";
import { GET } from "@/app/resume.pdf/route";
import { currentResume, hasResume } from "@/lib/storage/resume";

const { send, auth } = vi.hoisted(() => ({ send: vi.fn(), auth: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/storage/r2", () => ({ storage: () => ({ client: { send }, Bucket: "memory" }) }));

const origin = "https://example.org";
function request(body: unknown, method = "PUT", site = origin) {
  return new Request(origin + "/api/admin/resume", {
    method, headers: { "Content-Type": "application/json", origin: site }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv("ENABLE_STORAGE", "true");
  vi.stubEnv("ENABLE_AUTH", "true");
  vi.stubEnv("ADMIN_EMAIL", "admin@example.org");
  vi.stubEnv("ADMIN_ORIGIN", origin);
  auth.mockResolvedValue({ user: { email: "admin@example.org" } });
  let stored: Uint8Array | undefined;
  let revision = 0;
  send.mockImplementation(async command => {
    if (command instanceof PutObjectCommand) {
      expect(command.input.ContentType).toBe("application/pdf");
      expect(command.input.Metadata?.owner).toBe("olamosob-portfolio");
      stored = command.input.Body as Uint8Array;
      revision++;
      return {};
    }
    if (!stored) throw { $metadata: { httpStatusCode: 404 } };
    const head = { ETag: String(revision), Metadata: { owner: "olamosob-portfolio" },
      ContentLength: stored.length, ContentType: "application/pdf", LastModified: new Date() };
    if (command instanceof HeadObjectCommand) return head;
    if (command instanceof GetObjectCommand) return { ...head, Body: {
      transformToWebStream: () => new Response(new Uint8Array(stored!)).body,
    } };
    if (command instanceof DeleteObjectCommand) { stored = undefined; return {}; }
    throw new Error("Unexpected storage request");
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

test("the dashboard rejects unauthorized writes, stale versions, invalid and oversized files", async () => {
  auth.mockResolvedValueOnce(null);
  expect((await PUT(request({}))).status).toBe(401);
  expect((await DELETE(request({}, "DELETE", "https://other.example.org"))).status).toBe(403);
  expect(send).not.toHaveBeenCalled();
  for (const pdf of ["", "bad~", Buffer.from("%PDF-fake%%EOF").toString("base64"), "a".repeat(4195000)]) {
    expect((await PUT(request({ version: null, pdf }))).status).toBe(400);
  }
  expect((await DELETE(request({ version: "stale" }, "DELETE"))).status).toBe(409);
  expect((await GET()).status).toBe(404);
});

test("private uploads publish, invalidate, replace and remove the downloadable PDF in memory", async () => {
  const document = await PDFDocument.create();
  document.addPage();
  const pdf = await document.saveAsBase64();
  expect(await hasResume()).toBe(false);
  expect((await PUT(request({ version: null, pdf }))).status).toBe(200);
  expect(await hasResume()).toBe(true);
  expect((await currentResume())?.version).toBe("1");
  const file = await GET();
  expect(file.headers.get("content-disposition")).toContain("attachment");
  expect(Buffer.from(await file.arrayBuffer()).toString("base64")).toBe(pdf);
  expect((await PUT(request({ version: null, pdf }))).status).toBe(409);
  document.addPage();
  expect((await PUT(request({ version: "1", pdf: await document.saveAsBase64() }))).status).toBe(200);
  expect((await currentResume())?.version).toBe("2");
  expect((await DELETE(request({ version: "2" }, "DELETE"))).status).toBe(200);
  expect(await hasResume()).toBe(false);
  expect((await GET()).status).toBe(404);
  expect(revalidateTag).toHaveBeenCalledTimes(3);
});
