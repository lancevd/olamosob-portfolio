"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, BriefcaseBusiness, FileText, FolderOpen, Inbox, LayoutDashboard, Menu, X } from "lucide-react";
import { Logout } from "./controls";

const links = [
  ["Overview", "/dashboard", LayoutDashboard],
  ["Projects", "/dashboard/projects", FolderOpen],
  ["Experience", "/dashboard/experience", BriefcaseBusiness],
  ["Messages", "/dashboard/messages", Inbox],
  ["Résumé", "/dashboard/resume", FileText],
] as const;

export function Sidebar({ current, unread }: { current: string; unread: number }) {
  const contents = <>
    <div className="side-brand"><span>OM</span>Portfolio</div>
    <nav aria-label="Dashboard">
      {links.map(([label, href, Icon]) => <a key={label} className="side-link" href={href}
        aria-current={label === current ? "page" : undefined}>
        <Icon size={19} aria-hidden />{label}
        {label === "Messages" && unread > 0 && <b aria-label={unread + " unread"}>{unread}</b>}
      </a>)}
    </nav>
    <div className="side-bottom">
      <a className="side-link" href="/" target="_blank" rel="noopener noreferrer">View portfolio <ArrowUpRight size={18} /></a>
      <div className="side-profile">Olamide Winner Mosobalaje<small>Administrator</small></div>
      <Logout />
    </div>
  </>;
  return <>
    <a className="skip" href="#content">Skip to content</a>
    <aside className="desk-side">{contents}</aside>
    <Dialog.Root>
      <div className="desk-mobile">
        <Dialog.Trigger aria-label="Open navigation"><Menu /></Dialog.Trigger>Portfolio
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="desk-shade" />
        <Dialog.Content className="desk-side desk-drawer" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Portfolio navigation</Dialog.Title>
          <Dialog.Close aria-label="Close navigation"><X /></Dialog.Close>
          {contents}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
