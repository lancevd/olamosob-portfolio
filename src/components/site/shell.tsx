"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Preferences, useConsent } from "./consent";
import * as Dialog from "@radix-ui/react-dialog";
import * as Toggle from "@radix-ui/react-toggle-group";
import { Palette, type Summaries } from "./palette";
import { ThemeProvider, useTheme } from "next-themes";
import { ArrowRight, Menu, Monitor, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Button } from "@/components/ui/button";
import { brand } from "@/content/site";
import { ResumeAvailable, ResumeLink } from "./resume-link";

const sections = ["Work", "About", "Contact"] as const;
const modes = [["light", Sun], ["dark", Moon], ["system", Monitor]] as const;
type Panel = "Menu" | "Commands" | "Cookie preferences";

function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <Toggle.Root type="single" className="themes" aria-label="Theme"
      value={ready ? theme ?? "system" : "system"}
      onValueChange={(value) => { if (value) setTheme(value); }}>
      {modes.map(([mode, Icon]) => (
        <Toggle.Item key={mode} value={mode} aria-label={mode + " theme"} title={mode + " theme"}>
          <Icon size={16} aria-hidden />
        </Toggle.Item>
      ))}
    </Toggle.Root>
  );
}

function Navigation({ close }: { close?: () => void }) {
  const segment = useSelectedLayoutSegment();
  const active = sections.findIndex(name => name.toLowerCase() === segment);
  return (
    <nav aria-label="Main" data-active={active}>
      {sections.map((name, index) => <Link className="button" key={name} href={"/" + name.toLowerCase()}
        aria-current={active === index ? "page" : undefined} onClick={close}>{name}</Link>)}
    </nav>
  );
}

export function Actions() {
  return (
    <div className="actions">
      <Link className="button primary" href="/work">View work <ArrowRight size={18} /></Link>
      <Link className="button secondary" href="/contact">Contact <ArrowRight size={18} /></Link>
      <ResumeLink />
    </div>
  );
}

export function Shell({ children, projects, resumeAvailable }: { children: ReactNode; projects: Summaries; resumeAvailable: boolean }) {
  const consent = useConsent();
  const [shortcut, setShortcut] = useState("Ctrl K");
  const [panel, setPanel] = useState<Panel | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const search = useRef<HTMLButtonElement>(null);
  function open(next: Panel) {
    if (!panel) {
      const focused = document.activeElement;
      trigger.current = focused instanceof HTMLElement && focused !== document.body ? focused : search.current;
    }
    setPanel(next);
  }
  useEffect(() => {
    if (/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setShortcut("⌘K");
  }, []);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (!event.repeat && !event.isComposing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (panel === "Commands") setPanel(null);
        else open("Commands");
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [panel]);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ResumeAvailable value={resumeAvailable}>
        <a className="skip" href="#main">Skip to content</a>
        <header id="top">
          <div className="wrap bar">
            <Link href="/" className="brand" aria-label={brand + " home"}>
              <svg width="38" height="28" viewBox="0 0 38 28" aria-hidden="true">
                <path fill="currentColor" d="M0 26 13 2h7L7 26zm11 0L24 2h7L18 26zm11 0L32 8l5 9-5 9z" />
              </svg>
              <span>{brand}</span>
            </Link>
            <Navigation />
            <div className="tools">
              <Button ref={search} className="search" aria-label="Open commands" aria-keyshortcuts="Control+k Meta+k" onClick={() => open("Commands")}>
                <Search size={17} /><kbd>{shortcut}</kbd>
              </Button>
              <ThemeSwitch />
              <Button className="menu" aria-label="Open menu" onClick={() => open("Menu")}><Menu size={22} /></Button>
            </div>
          </div>
        </header>
        <Preferences value={() => open("Cookie preferences")}>{children}</Preferences>
        {consent.analytics}
        {consent.prompt && !panel && <aside className="cookie-banner" aria-label="Cookie preferences">
          <strong>Analytics cookies</strong>{consent.controls()}
        </aside>}
        <Dialog.Root open={!!panel} onOpenChange={(value) => { if (!value) setPanel(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className={panel === "Commands" ? "panel command-panel" : "panel"} aria-describedby={undefined}
              onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus({ preventScroll: true }); }}>
              <Dialog.Title className={panel === "Commands" ? "sr-only" : undefined}>{panel}</Dialog.Title>
              <Dialog.Close asChild><Button className="close" aria-label="Close"><X size={20} /></Button></Dialog.Close>
              {panel === "Commands" ? <Palette projects={projects} preferences={() => open("Cookie preferences")} close={() => setPanel(null)} /> :
                panel === "Cookie preferences" ? consent.controls(() => setPanel(null)) :
                <Navigation close={() => setPanel(null)} />}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </ResumeAvailable>
    </ThemeProvider>
  );
}
