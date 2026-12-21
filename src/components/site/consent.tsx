"use client";

import { createContext, useContext, useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Analytics = dynamic(() => import("@next/third-parties/google").then(mod => mod.GoogleAnalytics), { ssr: false });
const ga = process.env.NODE_ENV === "production" ? process.env.NEXT_PUBLIC_GA_ID : undefined;
const key = "portfolio.analytics.v1";
type Choice = "accept" | "decline";
export const Preferences = createContext(() => {});

export function CookieLink() {
  const open = useContext(Preferences);
  return <button className="preferences" onClick={open}>Cookie preferences</button>;
}

function disableAnalytics(id: string) {
  Reflect.set(window, "ga-disable-" + id, true);
  const labels = location.hostname.split(".");
  const domains = ["", ...labels.map((_, index) => "; Domain=" + labels.slice(index).join("."))];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.trim().split("=")[0];
    if (name === "_ga" || name === "_ga_" + id.slice(2)) {
      for (const domain of domains) document.cookie = name + "=; Max-Age=0; Path=/" + domain;
    }
  }
}

export function useConsent() {
  const [choice, setChoice] = useState<Choice | null>();
  useEffect(() => {
    function restore() {
      let saved = null;
      try { saved = localStorage.getItem(key); } catch { /* No persistent storage. */ }
      setChoice(saved === "accept" || saved === "decline" ? saved : null);
    }
    if (choice === undefined) restore();
    function sync(event: StorageEvent) {
      if (event.key === key || !event.key) {
        if (ga && choice === "accept" && event.newValue !== "accept") {
          disableAnalytics(ga);
          location.reload();
        } else restore();
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [choice]);
  function save(value: Choice) {
    try { localStorage.setItem(key, value); } catch { /* Keep the choice for this page. */ }
    if (ga && choice === "accept" && value === "decline") {
      disableAnalytics(ga);
      location.reload();
    }
    setChoice(value);
  }
  return {
    prompt: !!ga && choice === null,
    analytics: ga && choice === "accept" ? <Analytics gaId={ga} /> : null,
    controls: (close?: () => void) => ga ? <>
      <p>Google Analytics uses optional cookies to measure which pages people visit. You can change your choice in the footer.</p>
      {choice && <p role="status">Analytics is {choice === "accept" ? "on" : "off"}.</p>}
      <div className="cookie-actions">
        <button className="button secondary" onClick={() => { save("decline"); close?.(); }}>Decline</button>
        <button className="button secondary" onClick={() => { save("accept"); close?.(); }}>Accept</button>
      </div>
    </> : <p role="status">No optional cookies are enabled on this site.</p>,
  };
}
