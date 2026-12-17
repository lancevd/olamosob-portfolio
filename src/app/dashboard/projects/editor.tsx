"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { blankProject, sectionNames, slugify, type Editable, type RecordData, type Media } from "@/schemas/project";
import { MediaField } from "./media";
import { StudyLayout } from "@/components/site/study-layout";
import { preview } from "./preview";
import { send } from "./client";

const RichEditor = dynamic(() => import("./rich-editor"), { ssr: false });
const groups = ["Details", "Case study", "Media", "Metrics & SEO"] as const;

export function Editor({ initial, storage }: { initial?: RecordData; storage: boolean }) {
  const [project, setProject] = useState<Editable>(() => initial ?? blankProject());
  const [saved, setSaved] = useState(initial);
  const [group, setGroup] = useState<string>(groups[0]);
  const [manualSlug, setManualSlug] = useState(!!initial);
  const [stack, setStack] = useState(project.stack.join(", "));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [rendered, setRendered] = useState<ReactNode>();
  const latest = useRef(project);
  const attempted = useRef<Editable | null>(null);
  const leaving = useRef(false);
  const saving = useRef(false);
  const draft = project.status === "draft";

  function change(patch: Partial<Editable>) {
    latest.current = { ...latest.current, ...patch };
    setProject(latest.current);
    setDirty(true);
    setNote("Unsaved changes");
  }

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (!leaving.current && (dirty || busy)) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy]);

  async function save(status: Editable["status"], automatic = false) {
    if (saving.current) return;
    if (!automatic && status !== project.status &&
        !confirm(status === "published" ? "Publish this project on the public site?" : "Remove this project from the public site and save it as a draft?")) return;
    saving.current = true;
    attempted.current = project;
    setBusy(true);
    setNote("Saving…");
    try {
      const { id, publishedAt, order, revision, ...fields } = project as RecordData;
      const row = await send<RecordData>(saved ? "projects/" + saved.id : "projects", saved ? "PATCH" : "POST",
        { ...fields, status, revision: saved?.revision, cover: project.cover ?? null, architectureDiagram: project.architectureDiagram ?? null });
      if (!saved) window.history.replaceState({ ...window.history.state }, "", "/dashboard/projects/" + row.id);
      setSaved(row);
      const unchanged = latest.current === project;
      latest.current = unchanged ? row : { ...latest.current, status };
      setProject(latest.current);
      setDirty(!unchanged);
      setNote(!unchanged ? "Unsaved changes" : automatic ? "Draft saved automatically" :
        status === "draft" ? "Draft saved" : "Published changes saved");
    } catch (error) { setNote((error as Error).message); }
    finally { saving.current = false; setBusy(false); }
  }

  useEffect(() => {
    if (!dirty || !draft || busy || !project.title.trim() || attempted.current === project) return;
    const timer = setTimeout(() => void save("draft", true), 1800);
    return () => clearTimeout(timer);
  }, [project, dirty, busy, draft]);

  async function remove() {
    if (!saved || !confirm("Permanently delete “" + saved.title + "” and its unused media?")) return;
    setBusy(true);
    try {
      await send("projects/" + saved.id, "DELETE", { revision: saved.revision });
      leaving.current = true;
      window.location.replace("/dashboard/projects?deleted=1");
    } catch (error) { setNote((error as Error).message); setBusy(false); }
  }

  async function showPreview() {
    setBusy(true);
    try {
      const result = await preview(project);
      if (!result) setNote("Check title, slug, links, metrics and image descriptions before previewing.");
      else { setRendered(<StudyLayout project={project} sectionsContent={result}/>); window.scrollTo(0,0); }
    } catch { setNote("Preview unavailable. Check your session and try again."); }
    finally { setBusy(false); }
  }

  if (rendered) return <div className="live-preview" onKeyDown={event => { if (event.key === "Escape") setRendered(null); }}>
    <div className="preview-bar">Private preview<button autoFocus onClick={() => setRendered(null)}>Return to editor</button></div>
    {rendered}
  </div>;

  const images = [project.cover, ...project.gallery, project.architectureDiagram].filter((item): item is Media => !!item);
  return <>
    <a href="/dashboard/projects" className="manage-note">← All projects</a>
    <h1>{saved ? "Edit project" : "New project"}</h1>
    <div className="edit-actions">
      <span className={"state " + project.status}>{project.status}</span>
      <button disabled={busy} onClick={showPreview}>Preview</button>
      <button disabled={busy} onClick={() => save(project.status)}>{draft ? "Save draft" : "Save changes"}</button>
      <button className={draft ? "primary" : ""} disabled={busy} onClick={() => save(draft ? "published" : "draft")}>
        {draft ? "Publish" : "Unpublish"}
      </button>
      <p role="status">{note}</p>
    </div>
    <div className="edit-tabs">{groups.map(name =>
      <button key={name} aria-pressed={group === name} onClick={() => setGroup(name)}>{name}</button>)}</div>
    <div className="edit-panel">
      {group === "Details" && <>
        <label>Title<input value={project.title} onChange={e => change({ title: e.target.value,
          ...(!manualSlug && { slug: slugify(e.target.value) }) })}/></label>
        <label>Slug<input value={project.slug} onChange={e => { setManualSlug(true); change({ slug: e.target.value }); }}/></label>
        <label>Tagline<input maxLength={140} value={project.tagline} onChange={e => change({ tagline: e.target.value })}/></label>
        <div className="field-grid">
          <label>Role<input value={project.role} onChange={e => change({ role: e.target.value })}/></label>
          <label>Ownership<input value={project.ownership} onChange={e => change({ ownership: e.target.value })}/></label>
          <label>Year (optional)<input type="number" value={project.year ?? ""} onChange={e => change({ year: e.target.value ? Number(e.target.value) : null })}/></label>
          <label>Stack (comma separated)<input value={stack} onChange={e => {
            setStack(e.target.value);
            change({ stack: [...new Set(e.target.value.split(",").map(value => value.trim()).filter(Boolean))] });
          }}/></label>
          {(["live","application","repo","video"] as const).map(key => <label key={key}>{key} URL
            <input type="url" value={project.links[key] ?? ""} onChange={e => change({ links: { ...project.links, [key]: e.target.value || undefined } })}/>
          </label>)}
        </div>
        <label className="feature-box"><input type="checkbox" checked={project.featured} onChange={e => change({ featured: e.target.checked })}/>Featured on home</label>
      </>}
      {group === "Case study" && sectionNames.map(key => <div key={key}>
        <h2>{key}</h2>
        <RichEditor name={key} value={project.sections[key]} images={images}
          change={doc => change({ sections: { ...latest.current.sections, [key]: doc } })}/>
      </div>)}
      {group === "Media" && <>
        {!storage && <p>Uploads are disabled until Cloudflare R2 is configured.</p>}
        <MediaField name="Cover" storage={storage} files={project.cover ? [project.cover] : []} change={files => change({ cover: files[0] })}/>
        <MediaField name="Gallery" storage={storage} multiple files={project.gallery} change={gallery => change({ gallery })}/>
        <MediaField name="Architecture diagram" storage={storage} files={project.architectureDiagram ? [project.architectureDiagram] : []}
          change={files => change({ architectureDiagram: files[0] })}/>
      </>}
      {group === "Metrics & SEO" && <>
        {project.metrics.map((metric, index) => <div className="field-grid" key={index}>
          {(["label","value","note"] as const).map(key => <label key={key}>{key}
            <input value={metric[key] ?? ""} onChange={e => change({
              metrics: project.metrics.map((item,i) => index === i ?
                { ...item, [key]: key === "note" && !e.target.value ? undefined : e.target.value } : item),
            })}/>
          </label>)}
          <button onClick={() => change({ metrics: project.metrics.filter((_, i) => i !== index) })}>Remove metric</button>
        </div>)}
        <button onClick={() => change({ metrics: [...project.metrics, { label: "", value: "" }] })}>Add metric</button>
        {(["title","description"] as const).map(key => <label key={key}>SEO {key}
          <input value={project.seo[key] ?? ""} onChange={e => change({ seo: { ...project.seo, [key]: e.target.value || undefined } })}/>
        </label>)}
      </>}
    </div>
    {saved && <button className="delete-project" disabled={busy} onClick={remove}>Delete project</button>}
  </>;
}
