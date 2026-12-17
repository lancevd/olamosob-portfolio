import "server-only";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import { hasSession, guardMutation } from "@/lib/auth/guard";
import { privateHeaders, denied } from "@/lib/auth/access";
import { ProjectModel } from "@/models/project";
import { blankProject, editableSchema, publishSchema, slugify, type Editable } from "@/schemas/project";
import { cleanup, verifyMedia } from "@/lib/storage/media";

const idSchema = z.string().regex(/^[a-f0-9]{24}$/);
const revision = z.int().nonnegative();
const fields = editableSchema.omit({ publishedAt: true, order: true }).partial().extend({
  revision: revision.optional(), architectureDiagram: editableSchema.shape.architectureDiagram.nullable(),
  cover: editableSchema.shape.cover.nullable(),
}).strict();
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: privateHeaders });
const error = (message: string, status = 400) => reply({ error: message }, status);
const conflict = () => error("This project changed elsewhere. Reload before saving.", 409);
const missing = () => error("Project not found.", 404);

function invalidate(...slugs: string[]) {
  revalidateTag("projects", { expire: 0 });
  for (const path of ["/", "/work", "/sitemap.xml"]) revalidatePath(path);
  for (const slug of new Set(slugs)) {
    revalidateTag("project:" + slug, { expire: 0 });
    revalidatePath("/work/" + slug);
  }
}

function record(row: { _id: { toString(): string }; __v?: number }) {
  return { ...editableSchema.parse(row), id: String(row._id), revision: row.__v ?? 0 };
}

export async function readProjects(id?: string) {
  await connection();
  if (!await hasSession()) return denied();
  if (id !== undefined && !idSchema.safeParse(id).success) return missing();
  await connectDB();
  if (!id) return reply((await ProjectModel.find().sort({ order: 1, slug: 1 }).lean()).map(record));
  const row = await ProjectModel.findById(id).lean();
  return row ? reply(record(row)) : missing();
}

async function reorder(body: unknown) {
  const input = z.object({ ids: z.array(idSchema).min(1) }).strict().safeParse(body);
  if (!input.success) return error("Invalid order.");
  const { ids } = input.data;
  const rows = await ProjectModel.find().select("slug").lean();
  const byId = new Map(rows.map(row => [String(row._id), row.slug]));
  if (ids.length !== byId.size || new Set(ids).size !== ids.length || ids.some(id => !byId.has(id))) {
    return error("The project list changed. Refresh and try again.", 409);
  }
  await ProjectModel.bulkWrite(ids.map((_id, order) => ({
    updateOne: { filter: { _id }, update: { $set: { order } } },
  })));
  invalidate(...byId.values());
  return reply({ ok: true });
}

export async function mutate(request: Request, id?: string) {
  const denial = await guardMutation(request);
  if (denial) return denial;
  const body: unknown = await request.json().catch(() => null);
  try {
    await connectDB();
    if (id === "reorder") return await reorder(body);
    if (id !== undefined && !idSchema.safeParse(id).success) return missing();
    const old = id ? await ProjectModel.findById(id).lean() : null;
    if (id && !old) return missing();
    const previous = old ? editableSchema.parse(old) : undefined;
    const version = old?.__v ?? 0;
    const filter = { _id: id, __v: old?.__v === undefined ? { $exists: false } : version };
    if (request.method === "DELETE" && previous) {
      const input = z.object({ revision }).strict().safeParse(body);
      if (!input.success || input.data.revision !== version) return conflict();
      if (!(await ProjectModel.deleteOne(filter)).deletedCount) return conflict();
      invalidate(previous.slug);
      await cleanup(previous);
      return reply({ ok: true });
    }
    const patch = fields.safeParse(body);
    if (!patch.success) return error("Check " + patch.error.issues[0].path.join(".") + " before saving.");
    if (old && patch.data.revision !== version) return conflict();
    const value = { ...(previous ?? blankProject()), ...patch.data };
    if (!value.slug) value.slug = slugify(value.title);
    if (value.cover === null) value.cover = undefined;
    if (value.architectureDiagram === null) value.architectureDiagram = undefined;
    const parsed = (value.status === "published" ? publishSchema : editableSchema).safeParse(value);
    if (!parsed.success) return error("Complete or correct " + parsed.error.issues.map(i => i.path.join(".")).join(", ") + ".");
    const project: Editable = parsed.data;
    if (!old) {
      const last = await ProjectModel.findOne().sort({ order: -1 }).select("order").lean();
      project.order = (last?.order ?? -1) + 1;
    }
    if (project.status === "published" && previous?.status !== "published" && !project.publishedAt) {
      project.publishedAt = new Date();
    }
    await ProjectModel.createIndexes();
    if (await ProjectModel.exists({ slug: project.slug, ...(id && { _id: { $ne: id } }) })) {
      return error("That slug is already taken.", 409);
    }
    try { await verifyMedia(project, previous); }
    catch { return error("Image verification failed. Check the upload and any inline image references."); }
    const { order, ...changes } = project;
    const unset = Object.fromEntries((["cover", "architectureDiagram"] as const)
      .filter(key => !changes[key]).map(key => [key, 1]));
    const saved = old ? await ProjectModel.findOneAndUpdate(filter,
      { $set: changes, $unset: unset, $inc: { __v: 1 } }, { returnDocument: "after" }).lean()
      : (await ProjectModel.create({ ...changes, order })).toObject();
    if (!saved) return conflict();
    invalidate(previous?.slug ?? project.slug, project.slug);
    if (previous) await cleanup(previous, project);
    return reply(record(saved), old ? 200 : 201);
  } catch (cause) {
    if ((cause as { code?: number })?.code === 11000) return error("That slug is already taken.", 409);
    return error("Could not complete the change. Reload and try again.", 503);
  }
}
