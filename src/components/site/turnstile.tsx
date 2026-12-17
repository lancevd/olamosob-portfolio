"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render(container: HTMLElement, options: {
        sitekey: string; action: string; size: string;
        callback: (value: string) => void;
        "expired-callback": () => void;
        "error-callback": () => void;
      }): string;
      remove(id: string): void;
    };
  }
}

export function Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const api = window.turnstile;
    if (!ready || !api || !host.current) return;
    const id = api.render(host.current, {
      sitekey: siteKey, action: "contact", size: "flexible",
      callback: (token) => { setFailed(false); onToken(token); },
      "expired-callback": () => onToken(""),
      "error-callback": () => { setFailed(true); onToken(""); },
    });
    return () => api.remove(id);
  }, [ready, siteKey, onToken]);

  return <>
    <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setReady(true)} onError={() => setFailed(true)} />
    <div ref={host} />
    {failed && <p role="alert">Verification failed. Please reload the page and try again.</p>}
  </>;
}
