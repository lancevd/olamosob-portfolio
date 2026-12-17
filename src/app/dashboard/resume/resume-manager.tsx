"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { resume, type ResumeInfo } from "@/lib/resume";

function encode(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

export function ResumeManager({ info }: { info: ResumeInfo | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [file, setFile] = useState<File>();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  function change(remove: boolean) {
    if (!remove && !file) return;
    const question = remove ? "Remove the public résumé and its download links?" :
      info ? "Replace the current public PDF with this file?" : "Publish this résumé for anyone to download?";
    if (!window.confirm(question)) return;
    setNotice("");
    setError("");
    start(async () => {
      try {
        const response = await fetch("/api/admin/resume", {
          method: remove ? "DELETE" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ version: info?.version ?? null, ...(!remove && file && { pdf: await encode(file) }) }),
        });
        if (!response.ok) {
          setError(response.status === 401 ? "Sign in again to continue." : (await response.json()).error);
          return;
        }
        setFile(undefined);
        setNotice(remove ? "Résumé removed." : "Résumé published.");
        start(() => router.refresh());
      } catch { setError("Could not update the PDF. Reload and try again."); }
    });
  }

  return <section className="resume-manager">
    <h2>{info ? "Published résumé" : "No résumé published"}</h2>
    {info && <div className="resume-current">
      <a className="inline-link" href={resume.file} download={resume.downloadName}><Download size={17}/>Download current PDF</a>
      <small>{Math.ceil(info.size / 1024)} KB · Updated {new Date(info.modified).toLocaleDateString("en-GB", { timeZone: "Africa/Lagos" })}</small>
    </div>}
    <p>Your PDF will be public on Home, About, the footer and the command palette. Check the contact details you want to share before publishing.</p>
    <label>Choose an unencrypted PDF up to 3 MB
      <input key={info?.version ?? "empty"} type="file" accept=".pdf,application/pdf" disabled={pending}
        onChange={event => {
          const next = event.target.files?.[0];
          const invalid = next && (next.size > resume.maxBytes || !next.size || !/\.pdf$/i.test(next.name));
          setNotice("");
          setError(invalid ? "Select a PDF up to 3 MB." : "");
          setFile(invalid ? undefined : next);
        }}/>
    </label>
    <div className="actions">
      <button className="button primary" disabled={pending || !file} onClick={() => change(false)}>
        <Upload size={17}/>{info ? "Replace résumé" : "Publish résumé"}
      </button>
      {info && <button className="button secondary" disabled={pending} onClick={() => change(true)}>Remove PDF</button>}
    </div>
    <p role="status">{pending ? "Updating…" : notice}</p>
    {error && <p role="alert">{error}</p>}
  </section>;
}
