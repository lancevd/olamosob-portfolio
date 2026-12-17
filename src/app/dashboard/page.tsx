import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight, FolderOpen, Inbox, Mail } from "lucide-react";
import { overview } from "@/lib/auth/overview";
import { Sidebar } from "./sidebar";

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  await connection();
  const data = await overview();
  if (!data) redirect("/dashboard/login");
  const { view } = await searchParams;
  if (view === "projects") redirect("/dashboard/projects");
  if (view === "messages") redirect("/dashboard/messages");
  return <div className="desk-home">
    <Sidebar current="Overview" unread={data.unread} />
    <div className="desk-body" id="content" tabIndex={-1}>
      <p className="desk-path">Portfolio <span>/</span> Overview</p>
      <h1>Dashboard</h1>
      <div className="desk-stats">
        <a href="/dashboard/projects">
          <FolderOpen aria-hidden />Total projects<ArrowUpRight aria-hidden />
          <strong>{data.projects}</strong>
        </a>
        <a href="/dashboard/messages?status=new">
          <Mail aria-hidden />Unread messages<ArrowUpRight aria-hidden />
          <strong>{data.unread}</strong>
        </a>
      </div>
      <div className="desk-panels">
        <section>
          <h2>Project overview</h2>
          {!data.items.length && <p className="desk-empty"><FolderOpen />No projects yet.</p>}
          {data.items.map(item => <div className="desk-row" key={item.slug}>
            {item.status === "published" ?
              <a href={"/work/" + item.slug} target="_blank" rel="noopener noreferrer">{item.title} <ArrowUpRight size={15} /></a>
              : item.title}
            <small>{item.status}</small>
          </div>)}
          {data.projects > data.items.length && <p>Showing the first {data.items.length} projects.</p>}
        </section>
        <section>
          <h2><a href="/dashboard/messages">Recent messages</a></h2>
          {!data.recent.length && <p className="desk-empty"><Inbox size={32} />No messages yet.</p>}
          {data.recent.map(row => <article key={row.id}><a href={"/dashboard/messages/" + row.id}>
            <div className="desk-row"><strong>{row.name}</strong><small>{row.status}</small></div>
            <p>{row.excerpt}</p>
          </a></article>)}
        </section>
      </div>
    </div>
  </div>;
}
