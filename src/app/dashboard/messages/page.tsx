import { connection } from "next/server";
import { redirect, notFound } from "next/navigation";
import { Inbox, Search, ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { filters, inboxUrl } from "@/lib/messages/query";
import { listMessages } from "@/lib/messages/read";
import { Badge, Mailbox, Received } from "./shared";
import { DeleteNotice } from "./actions";

const tabs = [["Inbox", undefined], ["Unread", "new"], ["Read", "read"], ["Archived", "archived"]] as const;

export default async function Messages({ searchParams }: PageProps<"/dashboard/messages">) {
  await connection();
  const query = filters.safeParse(await searchParams);
  if (!query.success) notFound();
  const filter = query.data;
  const data = await listMessages(filter);
  if (!data) redirect("/dashboard/login");
  return <Mailbox unread={data.unread}>
    <div className="mail-title">
      <h1>Messages</h1>
      <a href="/dashboard/messages?status=new">{data.unread} unread</a>
    </div>
    <DeleteNotice />
    <form className="mail-search" action="/dashboard/messages" method="get">
      {filter.status && <input type="hidden" name="status" value={filter.status}/>}
      <input type="search" name="q" aria-label="Search messages" maxLength={120}
        placeholder="Search sender, email or message" defaultValue={filter.q}/>
      <button className="button primary"><Search size={17} aria-hidden/>Search</button>
    </form>
    <div className="mail-filters">
      {tabs.map(([label, status]) => <a key={label} href={inboxUrl({ q: filter.q, status })}
        aria-current={filter.status === status ? "page" : undefined}>{label}</a>)}
    </div>
    <div className="mail-summary">
      <span>{data.total} {data.total === 1 ? "message" : "messages"}</span>
      {filter.q && <a href={inboxUrl({ status: filter.status })}>Clear search</a>}
    </div>
    <ul className="mail-list">
      {data.messages.map(item => <li key={item.id}>
        <a href={inboxUrl(filter, item.id)} className="mail-item">
          <span className="mail-avatar" aria-hidden>{Array.from(item.name)[0].toUpperCase()}</span>
          <div>
            <div className="mail-meta"><strong>{item.name}</strong><Badge status={item.status}/></div>
            <div className="mail-from">{item.email}</div>
            <p>{item.excerpt}</p>
          </div>
          <Received date={item.createdAt}/>
          <ChevronRight aria-hidden size={18}/>
        </a>
      </li>)}
    </ul>
    {!data.messages.length && <div className="mail-empty">
      <Inbox size={36} aria-hidden/>
      <strong>{filter.q ? "No matching messages" : filter.status === "archived" ? "No archived messages" :
        filter.status === "new" ? "No unread messages" : filter.status === "read" ? "No read messages" : "Your inbox is empty"}</strong>
      {filter.q || filter.status ? <a href="/dashboard/messages">Back to inbox</a> :
        <p>New submissions from your contact form will appear here.</p>}
    </div>}
    {data.pages > 1 && <div className="mail-pages">
      {data.page > 1 && <a href={inboxUrl({ ...filter, page: String(data.page - 1) })}><ArrowLeft size={16}/>Previous</a>}
      <span>Page {data.page} of {data.pages}</span>
      {data.page < data.pages && <a href={inboxUrl({ ...filter, page: String(data.page + 1) })}>Next<ArrowRight size={16}/></a>}
    </div>}
  </Mailbox>;
}
