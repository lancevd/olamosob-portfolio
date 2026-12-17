"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { signIn, signOut } from "next-auth/react";

export function Login() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return <form method="post" onSubmit={async event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setFailed(false);
    try {
      const result = await signIn("credentials", {
        redirect: false, redirectTo: "/dashboard",
        email: data.get("email"), password: data.get("password"),
      });
      if (result?.ok && !result.error && result.url) {
        window.location.replace("/dashboard");
        return;
      }
    } catch { /* Keep failures indistinguishable. */ }
    setFailed(true);
    setBusy(false);
  }}>
    <label>Email<input name="email" type="email" autoComplete="username" required /></label>
    <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
    {failed && <p role="alert">Unable to sign in. Check your details or try again later.</p>}
    <button className="button primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
  </form>;
}

export function Logout() {
  const [failed, setFailed] = useState(false);
  return <>
    <button className="side-link" onClick={async () => {
      try {
        await signOut({ redirect: false });
        window.location.replace("/dashboard/login");
      } catch { setFailed(true); }
    }}><LogOut size={18} aria-hidden />Sign out</button>
    {failed && <p role="alert">Sign out failed. Please retry.</p>}
  </>;
}
