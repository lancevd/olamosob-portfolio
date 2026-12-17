"use client";

import { createContext, useContext } from "react";
import { resume } from "@/lib/resume";

export const ResumeAvailable = createContext(false);

export function ResumeLink({ label = "Résumé" }: { label?: string }) {
  return useContext(ResumeAvailable) ? <a className="inline-link" href={resume.file} download={resume.downloadName}>{label}</a> : null;
}
