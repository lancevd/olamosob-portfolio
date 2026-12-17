"use client";

import { useState } from "react";
import { uploadSchema } from "@/schemas/upload";
import type { Media } from "@/schemas/project";
import { move, send } from "./client";

async function upload(file: File, alt: string): Promise<Media> {
  const input = uploadSchema.safeParse({ filename: file.name, size: file.size, contentType: file.type });
  if (!input.success) throw new Error("Choose a PNG, JPEG, WebP or AVIF up to 5 MB.");
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = 12;
  canvas.height = Math.min(48, Math.max(1, Math.round(height * 12 / width)));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blurDataURL = canvas.toDataURL("image/jpeg", .55);
  const signed = await send<{ key: string; publicUrl: string; uploadUrl: string }>("uploads/presign", "POST", input.data);
  const response = await fetch(signed.uploadUrl, {
    method: "PUT", body: file, headers: { "Content-Type": file.type, "If-None-Match": "*" },
  });
  if (!response.ok) throw new Error("Upload failed. Check storage settings and try again.");
  return { key: signed.key, url: signed.publicUrl, width, height, alt, blurDataURL };
}

export function MediaField({ name, files, change, storage, multiple = false }: {
  name: string; files: Media[]; change: (files: Media[]) => void; storage: boolean; multiple?: boolean;
}) {
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  async function add(file?: File) {
    if (!file || busy || !storage) return;
    if (!alt.trim()) return setNote("Enter alt text before uploading.");
    setBusy(true);
    setNote("Uploading…");
    try {
      const asset = await upload(file, alt.trim());
      change(multiple ? [...files, asset] : [asset]);
      setAlt("");
      setNote("Uploaded. Save the project to attach it.");
    } catch (error) { setNote((error as Error).message); }
    finally { setBusy(false); }
  }
  return <fieldset className="media-field" disabled={busy}>
    <legend>{name}</legend>
    {files.map((file, index) => <div key={file.key} className="file-row" draggable={multiple}
      onDragStart={e => e.dataTransfer.setData("application/x-gallery", file.key)}
      onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault();
        const from = files.findIndex(item => item.key === e.dataTransfer.getData("application/x-gallery"));
        if (from >= 0) change(move(files, from, index));
      }}>
      <img src={file.url} alt={file.alt} width={90} height={64} />
      <label>Alt text<input value={file.alt} onChange={e => change(files.map((item, i) =>
        i === index ? { ...file, alt: e.target.value } : item))}/></label>
      {multiple && <>
        <button disabled={!index} onClick={() => change(move(files,index,index-1))}>Up</button>
        <button disabled={index === files.length-1} onClick={() => change(move(files,index,index+1))}>Down</button>
      </>}
      <button onClick={() => {
        if (confirm("Remove this image? Saving will delete it from storage if no other project uses it.")) {
          change(files.filter((_, i) => i !== index));
        }
      }}>Remove</button>
    </div>)}
    {storage && <>
      <label>New image alt text<input value={alt} onChange={e => setAlt(e.target.value)} /></label>
      <label className="drop" onDragOver={e => e.preventDefault()} onDrop={e => {
        e.preventDefault(); void add(e.dataTransfer.files[0]);
      }}>Drop an image or choose a file · 5 MB maximum
        <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e => {
          void add(e.target.files?.[0]); e.target.value = "";
        }}/>
      </label>
    </>}
    <p role="status">{note}</p>
  </fieldset>;
}
