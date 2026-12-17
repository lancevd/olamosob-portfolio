"use client";

import Image, { type ImageProps } from "next/image";
import { useSyncExternalStore, ViewTransition, type ReactNode } from "react";

const motionQuery = "(prefers-reduced-motion: no-preference)";

function subscribe(update: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", update);
  return () => preference.removeEventListener("change", update);
}

function supported() {
  return typeof document.startViewTransition === "function" && window.matchMedia(motionQuery).matches;
}

export function Shared({ slug, part, children }: {
  slug: string; part: "cover" | "title"; children: ReactNode;
}) {
  const enabled = useSyncExternalStore(subscribe, supported, () => false);
  return <ViewTransition name={part + "-" + slug} default="none" share={enabled ? "shared-" + part : "none"}>
    {children}
  </ViewTransition>;
}

export function ProjectImage(props: ImageProps) {
  return <Image {...props} onLoad={event => {
    event.currentTarget.dataset.loaded = "true";
  }}/>;
}

export function Spotlight({ children }: { children: ReactNode }) {
  return <div className="crop" onPointerMove={event => {
    if (event.pointerType === "touch" ||
        !window.matchMedia("(hover:hover) and (pointer:fine) and " + motionQuery).matches) return;
    const card = event.currentTarget;
    const bounds = card.getBoundingClientRect();
    const glow = card.querySelector<HTMLElement>(".spotlight");
    if (glow) {
      glow.style.transform = "translate3d(" + (event.clientX - bounds.left) + "px," +
        (event.clientY - bounds.top) + "px,0)";
    }
  }}>
    {children}<span className="spotlight" aria-hidden/>
  </div>;
}
