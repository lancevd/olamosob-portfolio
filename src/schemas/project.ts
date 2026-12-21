import { z } from "zod";

const text = z.string().trim().min(1);
const webUrl = z.httpUrl().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return !url.username && !url.password;
});
export const slugSchema = z.string().max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export function slugify(title: string) {
  return title.normalize("NFKD").replace(/\p{Mark}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 120).replace(/^-|-$/g, "");
}

export const mediaSchema = z.object({
  key: text,
  url: z.union([webUrl, z.enum(["/icon.svg", "/art/nimmart.svg", "/art/eval-hive.svg", "/art/tenurepage.svg", "/art/kingdrumz-empire.svg", "/covers/healthforce24.webp"])]),
  alt: text,
  width: z.int().positive(),
  height: z.int().positive(),
  blurDataURL: z.string().regex(/^data:image\/(png|jpeg|webp|avif);base64,[A-Za-z0-9+/]+=*$/).optional(),
});

const mark = z.discriminatedUnion("type", [
  z.object({ type: z.enum(["bold", "italic", "code"]) }),
  z.object({ type: z.literal("link"), attrs: z.object({
    href: z.union([webUrl, z.string().regex(/^mailto:[^\s?]+@[^\s?]+$/)]),
  }) }),
]);
const nodeFields = z.object({
  type: z.enum(["paragraph", "heading", "text", "bulletList", "orderedList", "listItem",
    "blockquote", "codeBlock", "image", "horizontalRule"]),
  attrs: z.object({
    level: z.union([z.literal(2), z.literal(3)]).optional(),
    src: webUrl.optional(),
    alt: text.optional(),
    language: text.nullable().optional(),
    start: z.int().positive().optional(),
  }).optional(),
  text: z.string().optional(),
  marks: z.array(mark).optional(),
});

type RichNode = z.infer<typeof nodeFields> & { content?: RichNode[] };
const node: z.ZodType<RichNode> = nodeFields.extend({
  content: z.lazy(() => z.array(node)).optional(),
}).refine((n) => {
  if (n.type === "image") return !!n.attrs?.src && !!n.attrs.alt;
  if (n.type === "heading") return !!n.attrs?.level;
  if (n.type === "text") return !!n.text && !n.content;
  return true;
}, "Incomplete rich text node");

export const richTextSchema = z.object({ type: z.literal("doc"), content: z.array(node) });
export type RichText = z.infer<typeof richTextSchema>;
export type Media = z.infer<typeof mediaSchema>;

export const sectionsSchema = z.object({
  problem: richTextSchema,
  audience: richTextSchema,
  architecture: richTextSchema,
  decisions: richTextSchema,
  challenges: richTextSchema,
  results: richTextSchema,
});

export const projectSchema = z.object({
  slug: slugSchema,
  title: text,
  tagline: text.max(140),
  status: z.enum(["draft", "published"]),
  featured: z.boolean(),
  order: z.int().nonnegative(),
  year: z.int().min(1000).max(9999).nullable(),
  role: text,
  ownership: text,
  stack: z.array(text),
  links: z.object({ live: webUrl.optional(), application: webUrl.optional(), repo: webUrl.optional(), video: webUrl.optional() }),
  cover: mediaSchema,
  gallery: z.array(mediaSchema),
  architectureDiagram: mediaSchema.optional(),
  sections: sectionsSchema,
  metrics: z.array(z.object({ label: text, value: text, note: text.optional() })),
  seo: z.object({ title: text.optional(), description: text.optional() }),
  publishedAt: z.date().optional(),
});

export const projectInputSchema = z.preprocess((value) => {
  if (value && typeof value === "object" && "title" in value && typeof value.title === "string" &&
      (!("slug" in value) || value.slug === undefined)) {
    return { ...value, slug: slugify(value.title) };
  }
  return value;
}, projectSchema);

export type Project = z.infer<typeof projectSchema>;

export const editableSchema = projectSchema.extend({
  tagline: z.string().trim().max(140),
  role: z.string().trim(),
  ownership: z.string().trim(),
  cover: mediaSchema.optional(),
});
export type Editable = z.infer<typeof editableSchema>;
export type RecordData = Editable & { id: string; revision: number };
export const sectionNames = Object.keys(sectionsSchema.shape) as (keyof Editable["sections"])[];

export function blankProject(): Editable {
  return {
    title: "", slug: "", tagline: "", status: "draft", order: 0, featured: false, year: null,
    role: "", ownership: "", stack: [], links: {}, gallery: [], metrics: [], seo: {},
    sections: sectionsSchema.parse(Object.fromEntries(sectionNames.map(key =>
      [key, { type: "doc", content: [{ type: "paragraph" }] }]))),
  };
}

export const publishSchema = projectSchema.superRefine((project, ctx) => {
  function meaningful(n: RichNode): boolean {
    return !!n.text?.trim() || n.type === "image" || !!n.content?.some(meaningful);
  }
  for (const key of sectionNames) {
    if (!project.sections[key].content.some(meaningful)) {
      ctx.addIssue({ code: "custom", path: ["sections", key], message: "Add content before publishing" });
    }
  }
});
