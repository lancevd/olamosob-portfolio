export const resume = {
  file: "/resume.pdf",
  downloadName: "Olamide-Winner-Mosobalaje-Resume.pdf",
  maxBytes: 3 * 1024 * 1024,
} as const;

export type ResumeInfo = { version: string; size: number; modified: string };
