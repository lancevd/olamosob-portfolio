"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Star, Plus, Eye } from "lucide-react";
import type { RecordData } from "@/schemas/project";
import { move, send } from "./client";

export function ProjectList({ initial, deleted }: { initial: RecordData[]; deleted: boolean }) {
  const [items, setItems] = useState(initial);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(deleted ? "Project deleted." : "");
  const filtered = !!search || !!status;
  const visible = items.filter(item => (!status || status === item.status) &&
    [item.title, item.slug, ...item.stack].join(" ").toLowerCase().includes(search.toLowerCase()));

  async function update(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("Saving…");
    try { await action(); }
    catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  function reorder(from: number, to: number) {
    if (filtered || from < 0 || from === to) return;
    const next = move(items, from, to);
    void update(async () => {
      await send("projects/reorder", "PATCH", { ids: next.map(item => item.id) });
      setItems(next);
      setMessage(items[from].title + " moved to position " + (to + 1) + ".");
    });
  }
  return <>
    <div className="manage-head"><h1>Projects</h1>
      <a className="button primary" href="/dashboard/projects/new"><Plus size={18}/>New project</a>
    </div>
    <div className="project-search">
      <input type="search" aria-label="Search projects" placeholder="Search by name, slug or technology" value={search}
        onChange={e => setSearch(e.target.value)} />
      <select aria-label="Filter status" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option>
      </select>
    </div>
    <p className="manage-note">{filtered ? "Clear filters to reorder." : "Drag a row or use the arrows to change the public order."}</p>
    <p role="status">{message}</p>
    <ol className="project-list">
      {visible.map((item, index) => <li key={item.id} draggable={!filtered && !busy}
        onDragStart={event => event.dataTransfer.setData("application/x-project", item.id)}
        onDragOver={e => e.preventDefault()} onDrop={event => {
          event.preventDefault();
          reorder(items.findIndex(row => row.id === event.dataTransfer.getData("application/x-project")), index);
        }}>
        <GripVertical size={18} aria-hidden/>
        <a className="project-name" href={"/dashboard/projects/" + item.id}>{item.title}<small>/{item.slug}</small></a>
        <span className={"state " + item.status}>{item.status}</span>
        <div className="project-tools">
          <button aria-label={"Feature " + item.title} title="Featured on home" aria-pressed={item.featured} disabled={busy}
            onClick={() => update(async () => {
              const result = await send<RecordData>("projects/" + item.id, "PATCH", { revision: item.revision, featured: !item.featured });
              setItems(items.map(row => row.id === item.id ? result : row));
              setMessage(item.title + (result.featured ? " featured." : " removed from featured projects."));
            })}><Star size={18} fill={item.featured ? "currentColor" : "none"}/></button>
          <a aria-label={"Preview " + item.title} title="Private preview" href={"/dashboard/projects/" + item.id + "/preview"}><Eye size={18}/></a>
          <button aria-label={"Move " + item.title + " up"} disabled={busy || filtered || !index} onClick={() => reorder(index,index-1)}><ArrowUp size={17}/></button>
          <button aria-label={"Move " + item.title + " down"} disabled={busy || filtered || index === items.length-1} onClick={() => reorder(index,index+1)}><ArrowDown size={17}/></button>
        </div>
      </li>)}
    </ol>
    {!visible.length && <p className="desk-empty">{filtered ? "No matching projects." : "No projects yet."}</p>}
  </>;
}
