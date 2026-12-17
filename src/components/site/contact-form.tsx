"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { contactSchema } from "@/schemas/contact";

export function ContactForm() {
  const { register, formState: { errors } } = useForm<z.infer<typeof contactSchema>>({
    resolver: zodResolver(contactSchema), mode: "onBlur",
  });
  return <form className="contact-form" noValidate onSubmit={(event) => event.preventDefault()}>
    <label htmlFor="name">Name</label>
    <input id="name" autoComplete="name" required {...register("name")} aria-invalid={!!errors.name} aria-describedby="name-error"/>
    <small id="name-error" role="alert">{errors.name && "Enter your name in 120 characters or fewer."}</small>
    <label htmlFor="email">Email</label>
    <input id="email" type="email" autoComplete="email" required {...register("email")} aria-invalid={!!errors.email} aria-describedby="email-error"/>
    <small id="email-error" role="alert">{errors.email && "Enter a valid email address."}</small>
    <label htmlFor="message">Message</label>
    <textarea id="message" rows={5} required {...register("message")} aria-invalid={!!errors.message} aria-describedby="message-error"/>
    <small id="message-error" role="alert">{errors.message && "Enter a message in 10,000 characters or fewer."}</small>
    <input hidden name="website" tabIndex={-1} autoComplete="off"/>
    <button type="submit" className="button" disabled>Send message</button>
  </form>;
}
