"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, ArrowUpRight } from "lucide-react";
import { contactSchema, type ContactInput } from "@/schemas/contact";
import { Turnstile } from "./turnstile";

type Session = { ticket: string; siteKey?: string };
const messages: Record<string, string> = {
  invalid: "Please check the form fields and try again.",
  challenge: "Please complete verification again.",
  early: "Please wait a few seconds before sending.",
  expired: "The form expired. Your draft is here. Please try again in a few seconds.",
  unavailable: "Sending is temporarily unavailable. Please try again later.",
};

export function ContactForm() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isValidating } } =
    useForm<ContactInput>({ resolver: zodResolver(contactSchema), mode: "onBlur" });
  const [session, setSession] = useState<Session>();
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [challenge, setChallenge] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (success) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function prepare() {
      try {
        const response = await fetch("/api/contact", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok || !data.enabled || !data.ticket) throw new Error();
        if (controller.signal.aborted) return;
        setSession(data);
        timer = setTimeout(() => setReady(true), 3000);
      } catch {
        if (!controller.signal.aborted) setError(messages.unavailable);
      }
    }
    void prepare();
    return () => { clearTimeout(timer); controller.abort(); };
  }, [attempt, success]);

  function refresh() {
    setSession(undefined);
    setReady(false);
    setChallenge("");
    setAttempt((value) => value + 1);
  }

  const send = handleSubmit(async (values, event) => {
    if (!ready || !session || isSubmitting) return;
    setError("");
    const website = new FormData(event?.target as HTMLFormElement).get("website");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website, ticket: session.ticket, challenge }),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        setSuccess(true);
        reset();
        return;
      }
      if (response.status === 429) {
        const minutes = Math.ceil(Number(response.headers.get("Retry-After") || 3600) / 60);
        setError(`Message limit reached. Please try again in ${minutes} min.`);
      } else {
        setError(messages[result.error] ?? messages.unavailable);
      }
      if (result.error === "expired" || session.siteKey) refresh();
    } catch {
      setError("We couldn’t confirm receipt. Check your connection before trying again.");
      if (session.siteKey) refresh();
    }
  });

  if (success) return <div className="contact-form confirmation">
    <CheckCircle2 size={44} aria-hidden />
    <p role="status">Thanks, your message was received.</p>
    <button type="button" className="inline-link" onClick={() => { refresh(); setSuccess(false); }}>
      Write another message
    </button>
  </div>;

  return <form className="contact-form" noValidate onSubmit={send} aria-busy={isSubmitting}>
    <label htmlFor="name">Name</label>
    <input id="name" autoComplete="name" required maxLength={120} {...register("name")} aria-invalid={!!errors.name} aria-describedby="name-error"/>
    <small id="name-error" role="alert">{errors.name && "Enter your name in 120 characters or fewer."}</small>
    <label htmlFor="email">Email</label>
    <input id="email" type="email" autoComplete="email" required maxLength={254} {...register("email")} aria-invalid={!!errors.email} aria-describedby="email-error"/>
    <small id="email-error" role="alert">{errors.email && "Enter a valid email address."}</small>
    <label htmlFor="message">Message</label>
    <textarea id="message" rows={5} required maxLength={10000} {...register("message")} aria-invalid={!!errors.message} aria-describedby="message-error"/>
    <small id="message-error" role="alert">{errors.message && "Enter a message in 10,000 characters or fewer."}</small>
    <input hidden name="website" tabIndex={-1} autoComplete="off"/>
    {session?.siteKey && <Turnstile key={attempt} siteKey={session.siteKey} onToken={setChallenge} />}
    <div role="status" className="form-status">
      {error || (isValidating ? "Checking details…" : isSubmitting ? "Sending…" : "")}
    </div>
    {error && !session && <button type="button" className="inline-link" onClick={() => {
      setError(""); refresh();
    }}>Retry connection</button>}
    <button type="submit" className="button primary"
      disabled={!ready || isSubmitting || !!(session?.siteKey && !challenge)}>
      {isSubmitting ? "Sending…" : "Send message"} <ArrowUpRight size={18} aria-hidden />
    </button>
    <noscript>JavaScript is required to send this form.</noscript>
  </form>;
}
