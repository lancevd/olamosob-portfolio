"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Toggle from "@radix-ui/react-toggle-group";
import { Command } from "cmdk";
import { ThemeProvider, useTheme } from "next-themes";
import { ArrowRight, ArrowUpRight, Menu, Monitor, Moon, Search, Sun, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { brand, site } from "@/content/site";

const sections = ["Work", "About", "Contact"] as const;
const modes = [["light", Sun], ["dark", Moon], ["system", Monitor]] as const;
type Panel = "Menu" | "Commands";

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
  return (
    <nav aria-label="Main">
      {sections.map((name) => <Link className="button" key={name} href={"/" + name.toLowerCase()} onClick={close}>{name}</Link>)}
    </nav>
  );
}

export function Actions() {
  return (
    <div className="actions">
      <Link className="button primary" href="/work">View work <ArrowRight size={18} /></Link>
      <Link className="button secondary" href="/contact">Contact <ArrowUpRight size={18} /></Link>
      {site.resume && <a href={site.resume.file} download={site.resume.downloadName}>Résumé</a>}
    </div>
  );
}

function Palette({ close }: { close: () => void }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  return (
    <Command label="Commands" loop>
      <Command.Input autoFocus placeholder="Search commands…" />
      <Command.List>
        <Command.Empty>No matches</Command.Empty>
        <Command.Group heading="Navigate">
          <Command.Item onSelect={() => { close(); router.push("/"); }}>Home</Command.Item>
          {sections.map((name) => <Command.Item key={name} onSelect={() => { close(); router.push("/" + name.toLowerCase()); }}>{name}</Command.Item>)}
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
      <>
        <a className="skip" href="#main">Skip to content</a>
        <header id="top">
          <div className="wrap bar">
            <Link href="/" className="brand" aria-label={brand + " home"}>
              <svg width="38" height="28" viewBox="0 0 38 28" aria-hidden="true">
                <path fill="currentColor" d="M0 26 13 2h7L7 26zm11 0L24 2h7L18 26zm11 0L32 8l5 9-5 9z" />
              </svg>
              <span>{brand.split(" ")[0]}<span className="surname"> {brand.split(" ").at(-1)}</span></span>
            </Link>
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
                <Navigation close={() => setPanel(null)} />}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </>
    </ThemeProvider>
  );
}
