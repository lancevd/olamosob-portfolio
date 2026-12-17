import { connection } from "next/server";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth/guard";
import { Login } from "../controls";

export default async function LoginPage() {
  await connection();
  if (await hasSession()) redirect("/dashboard");
  return <section className="desk-login">
    <div className="desk-art" aria-hidden="true"><span>OM</span></div>
    <div className="desk-form">
      <a href="/">← Portfolio</a>
      <p className="desk-label">Private dashboard</p>
      <h1>Sign in</h1>
      {process.env.ENABLE_AUTH === "true" ? <Login /> : <p>Admin sign-in is disabled.</p>}
    </div>
  </section>;
}
