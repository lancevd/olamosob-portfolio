"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Toggle from "@radix-ui/react-toggle-group";
import { Command } from "cmdk";
import { ThemeProvider, useTheme } from "next-themes";
import { ArrowRight, ArrowUpRight, Menu, Monitor, Moon, Search, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { brand, site } from "@/content/site";

const sections = ["Work", "About", "Contact"] as const;
const modes = [["light", Sun], ["dark", Moon], ["system", Monitor]] as const;
type Section = typeof sections[number];
type Panel = Section | "Menu" | "Commands";
const OpenPanel = createContext<(panel: Panel) => void>(() => {});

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

function Navigation() {
  const open = useContext(OpenPanel);
  return (
    <nav aria-label="Main">
      {sections.map((name) => <Button key={name} onClick={() => open(name)}>{name}</Button>)}
    </nav>
  );
}

export function Actions() {
  const open = useContext(OpenPanel);
  return (
    <div className="actions">
      <Button className="primary" onClick={() => open("Work")}>View work <ArrowRight size={18} /></Button>
      <Button className="secondary" onClick={() => open("Contact")}>Contact <ArrowUpRight size={18} /></Button>
      {site.resume && <a href={site.resume.file} download={site.resume.downloadName}>Résumé</a>}
    </div>
  );
}

function Palette({ close }: { close: () => void }) {
  const open = useContext(OpenPanel);
  const { setTheme } = useTheme();
  return (
    <Command label="Commands" loop>
      <Command.Input autoFocus placeholder="Search commands…" />
      <Command.List>
        <Command.Empty>No matches</Command.Empty>
        <Command.Group heading="Navigate">
          <Command.Item onSelect={() => { close(); window.location.hash = "top"; }}>Home</Command.Item>
          {sections.map((name) => <Command.Item key={name} onSelect={() => open(name)}>{name}</Command.Item>)}
        </Command.Group>
        <Command.Group heading="Theme">
          {modes.map(([mode, Icon]) => (
            <Command.Item key={mode} onSelect={() => { setTheme(mode); close(); }}>
              <Icon size={16} /> {mode} theme
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command>
  );
}

function Preview({ name }: { name: Section }) {
  if (name === "Contact" && site.email) return <a href={`mailto:${site.email}`}>{site.email}</a>;
  if (name === "About" && site.aboutShort !== "TODO") return <p>{site.aboutShort}</p>;
  return <p>{{
    Work: "Project case studies are coming soon.",
    About: "The developer profile is coming soon.",
    Contact: "Contact details are coming soon.",
  }[name]}</p>;
}

export function Shell({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  function open(next: Panel) {
    if (!panel && document.activeElement instanceof HTMLElement) trigger.current = document.activeElement;
    setPanel(next);
  }
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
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
      <OpenPanel.Provider value={open}>
        <a className="skip" href="#main">Skip to content</a>
        <header id="top">
          <div className="wrap bar">
            <a href="/" className="brand">
              <svg width="38" height="28" viewBox="0 0 38 28" aria-hidden="true">
                <path fill="currentColor" d="M0 26 13 2h7L7 26zm11 0L24 2h7L18 26zm11 0L32 8l5 9-5 9z" />
              </svg>
              {brand}
            </a>
            <Navigation />
            <div className="tools">
              <Button className="search" aria-label="Open commands" aria-keyshortcuts="Control+k Meta+k" onClick={() => open("Commands")}>
                <Search size={17} /><kbd>Ctrl K</kbd>
              </Button>
              <ThemeSwitch />
              <Button className="menu" aria-label="Open menu" onClick={() => open("Menu")}><Menu size={22} /></Button>
            </div>
          </div>
        </header>
        {children}
        <Dialog.Root open={!!panel} onOpenChange={(value) => { if (!value) setPanel(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className="panel" aria-describedby={undefined}
              onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus(); }}>
              <Dialog.Title>{panel}</Dialog.Title>
              <Dialog.Close asChild><Button className="close" aria-label="Close"><X size={20} /></Button></Dialog.Close>
              {panel === "Commands" ? <Palette close={() => setPanel(null)} /> :
                panel === "Menu" ? <Navigation /> : panel && <Preview name={panel} />}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </OpenPanel.Provider>
    </ThemeProvider>
  );
}
