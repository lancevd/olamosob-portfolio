import "server-only";
import { Schema, model, models, type Model } from "mongoose";
import { editableSchema, projectSchema, slugify, type Project } from "@/schemas/project";

const mixed = Schema.Types.Mixed;
const schema = new Schema<Project>({
  slug: { type: String, required: true, unique: true, default(this: Project) {
    return slugify(this.title ?? "");
  } },
  title: { type: String, required: true, trim: true },
  tagline: { type: String, required(this: Project): boolean { return this.status === "published"; }, maxlength: 140, trim: true },
  status: { type: String, enum: ["draft", "published"], default: "draft" },
  featured: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  year: { type: Number, default: null },
  role: { type: String, required(this: Project): boolean { return this.status === "published"; } },
  ownership: { type: String, required(this: Project): boolean { return this.status === "published"; } },
  stack: [String],
  links: { type: mixed, default: () => ({}) },
  cover: { type: mixed, required(this: Project): boolean { return this.status === "published"; } },
  gallery: [mixed],
  architectureDiagram: mixed,
  sections: { type: mixed, required: true },
  metrics: [mixed],
  seo: { type: mixed, default: () => ({}) },
  publishedAt: Date,
}, { timestamps: true, minimize: false });

schema.index({ status: 1, order: 1 });
schema.pre("validate", function () {
  const result = (this.status === 'draft' ? editableSchema : projectSchema).safeParse(this.toObject());
  if (result.success) this.set(result.data);
  else this.invalidate("project", "Invalid project fields");
});

export const ProjectModel: Model<Project> = models.Project ?? model<Project>("Project", schema);
