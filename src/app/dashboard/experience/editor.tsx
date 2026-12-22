"use client";

import { useState } from "react";
import { ArrowUp, ArrowDown, Plus, Trash2 } from "lucide-react";
import { experienceSchema, type Experience, type Position } from "@/schemas/experience";
import "./editor.css";

export function ExperienceEditor({ initial }: { initial: Experience }) {
  const [saved, setSaved] = useState(initial);
  const [rows, setRows] = useState(initial.entries);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function change(next: Position[]) {
    setRows(next);
    setError("");
    setMessage("");
  }
  function edit(i: number, patch: Partial<Position>) {
    change(rows.map((row, index) => index === i ? { ...row, ...patch } : row));
  }
  function move(i: number, offset: number) {
    const next = rows.slice();
    next.splice(i + offset, 0, ...next.splice(i, 1));
    change(next);
  }
  async function publish() {
    const input = experienceSchema.safeParse({ entries: rows, version: saved.version });
    if (!input.success) {
      const issue = input.error.issues[0];
      setError((typeof issue.path[1] === "number" ? "Position " + (issue.path[1]+1) + " — " : "") + issue.message);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/experience", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input.data),
      });
      if (!response.ok) {
        setError((await response.json()).error || "Sign in again and retry.");
        return;
      }
      setSaved({ entries: input.data.entries, version: saved.version + 1 });
      setRows(input.data.entries);
      setMessage("Experience updated on About.");
    } catch {
      setError("Could not confirm the update. Check your connection and retry.");
    } finally { setBusy(false); }
  }

  return <form className="career-editor" onSubmit={event => { event.preventDefault(); void publish(); }}>
    <div className="desk-row"><span>Roles appear on About in this order.</span>
      <a className="inline-link" href="/about#experience" target="_blank" rel="noopener noreferrer">View About ↗</a></div>
    {rows.map((row, i) => <section key={i}>
      <div className="desk-row">
        <h2>Position {i + 1}</h2>
        <div className="career-tools">
          <button type="button" disabled={busy || !i} onClick={() => move(i,-1)} aria-label={"Move position " + (i+1) + " up"}><ArrowUp size={18}/></button>
          <button type="button" disabled={busy || i === rows.length-1} onClick={() => move(i,1)} aria-label={"Move position " + (i+1) + " down"}><ArrowDown size={18}/></button>
          <button type="button" disabled={busy} aria-label={"Remove position " + (i+1)} onClick={() => {
            if (confirm("Remove " + (row.organization || "this position") + " from the list?")) change(rows.filter((_, index) => i !== index));
          }}><Trash2 size={18}/></button>
        </div>
      </div>
      <fieldset disabled={busy} aria-label={"Position " + (i+1)}>
        <label>Organization<input required maxLength={140} value={row.organization} onChange={e => edit(i,{organization:e.target.value})}/></label>
        <label>Role<input required maxLength={140} value={row.role} onChange={e => edit(i,{role:e.target.value})}/></label>
        <label>Start month<input required type="month" placeholder="YYYY-MM" value={row.start} onChange={e => edit(i,{start:e.target.value})}/></label>
        <label>End month<input required type="month" placeholder="YYYY-MM" disabled={row.end === null} min={row.start} value={row.end ?? ""} onChange={e => edit(i,{end:e.target.value})}/></label>
        <label className="current-role"><input type="checkbox" checked={row.end === null} onChange={e => edit(i,{end:e.target.checked ? null : ""})}/>I currently work here</label>
      </fieldset>
    </section>)}
    <button className="button secondary" type="button" disabled={busy || rows.length >= 100}
      onClick={() => change([...rows,{organization:"",role:"",start:"",end:null}])}><Plus size={18}/>Add position</button>
    <div className="career-save">
      <button className="button primary" disabled={busy || rows === saved.entries}>{busy ? "Saving…" : "Save changes"}</button>
      {rows !== saved.entries && <button type="button" disabled={busy} onClick={() => change(saved.entries)}>Discard changes</button>}
      <span role="status">{message}</span>
      {error && <span role="alert">{error}</span>}
    </div>
  </form>;
}
