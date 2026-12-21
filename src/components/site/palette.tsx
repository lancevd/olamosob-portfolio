"use client";

import { useContext, useState } from "react";
import { Command, defaultFilter } from "cmdk";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowUpRight, ArrowRight, Check, Copy, Download, FileText, FolderOpen,
  House, Mail, Moon, Search, Sun, UserRound, Monitor, Cookie } from "lucide-react";
import { ResumeAvailable } from "./resume-link";
import { resume } from "@/lib/resume";
import { site } from "@/content/site";
import type { Project } from "@/schemas/project";

export type Summaries = Pick<Project, "slug" | "title" | "tagline">[] | null;
const routes = [
  ["Home", "/", House], ["Work", "/work", FolderOpen],
  ["About", "/about", UserRound], ["Contact", "/contact", Mail],
] as const;

export function Palette({ projects, close, preferences }: { preferences?: () => void; projects: Summaries; close: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [notice, setNotice] = useState("");
  const dark = resolvedTheme === "dark";
  const { email, socials } = site;
  const available = useContext(ResumeAvailable);
  function navigate(path: string) {
    close();
    router.push(path);
  }
  function chooseTheme(theme: string) {
    setTheme(theme);
    close();
  }
  async function copyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setNotice("Copied " + email);
    } catch {
      setNotice("Copy this address manually — " + email);
    }
  }
  return <Command label="Commands" loop filter={(value, query, keywords) => {
    const term = query.trim().normalize("NFD").replace(/\p{Mark}/gu, "").toLowerCase();
    if (available && ["cv", "resume", "download resume"].includes(term)) {
      return value === "Download résumé" ? 1 : 0;
    }
    return defaultFilter(value, query, keywords);
  }}>
    <div className="command-search">
      <Search size={19} aria-hidden />
      <Command.Input autoFocus placeholder="Search projects and commands…" onValueChange={() => setNotice("")} />
    </div>
    <Command.List>
      <Command.Empty>No matches. Try a project name or page.</Command.Empty>
      <Command.Group heading="Navigate">
        {routes.map(([name, path, Icon]) => <Command.Item key={path} value={name} onSelect={() => navigate(path)}>
          <Icon size={17} aria-hidden/>{name}<ArrowRight className="command-end" size={16} aria-hidden/>
        </Command.Item>)}
      </Command.Group>
      {!!projects?.length && <Command.Group heading="Projects">
        {projects.map(({ slug, title, tagline }) =>
          <Command.Item key={slug} value={"project " + slug} keywords={[title, tagline]}
            onSelect={() => navigate("/work/" + slug)}>
            <FileText size={18} aria-hidden/>
            <span className="command-project"><strong>{title}</strong><small>{tagline}</small></span>
            <ArrowRight className="command-end" size={16} aria-hidden/>
          </Command.Item>)}
      </Command.Group>}
      <Command.Group heading="Actions">
        <Command.Item value="Toggle theme" keywords={["dark", "light"]} onSelect={() => chooseTheme(dark ? "light" : "dark")}>
          {dark ? <Sun size={17}/> : <Moon size={17}/>}Toggle theme
        </Command.Item>
        <Command.Item value="System theme" onSelect={() => chooseTheme("system")}><Monitor size={17}/>System theme</Command.Item>
        {email && <Command.Item value="Copy email" keywords={[email]} onSelect={copyEmail}>
          {notice.startsWith("Copied") ? <Check size={17}/> : <Copy size={17}/>}Copy email
        </Command.Item>}
        {available && <Command.Item value="Download résumé" keywords={["resume", "CV"]} onSelect={() => {
          const link = document.createElement("a");
          link.href = resume.file;
          link.download = resume.downloadName;
          link.click();
          close();
        }}><Download size={17}/>Download résumé</Command.Item>}
        {([["GitHub", socials.github], ["LinkedIn", socials.linkedin]] as const).map(([name, href]) =>
          href && <Command.Item key={name} value={"Open " + name} onSelect={() => {
            window.open(href, "_blank", "noopener,noreferrer");
            close();
          }}><ArrowUpRight size={17}/>Open {name}</Command.Item>)}
        <Command.Item value="Cookie preferences" onSelect={preferences}>
          <Cookie size={17}/>Cookie preferences
        </Command.Item>
      </Command.Group>
    </Command.List>
    <div className="command-foot">
      <span role="status">{notice || (projects === null ? "Project search is temporarily unavailable." : "")}</span>
      {!notice && projects !== null && <span aria-hidden="true">↑ ↓ Navigate　 ↵ Select　 Esc Close</span>}
    </div>
  </Command>;
}
