import { connection } from "next/server";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, Reply } from "lucide-react";
import { filters, inboxUrl, replyUrl } from "@/lib/messages/query";
import { messageDetail } from "@/lib/messages/read";
import { Badge, Mailbox, Received } from "../shared";
import { MessageActions } from "../actions";

export default async function Message({ params, searchParams }: PageProps<"/dashboard/messages/[id]">) {
  await connection();
  const { id } = await params;
  const result = await messageDetail(id);
  if (!result) redirect("/dashboard/login");
  const query = filters.safeParse(await searchParams);
  if (!query.success || !result.row) notFound();
  const back = inboxUrl(query.data);
  const { row } = result;
  const reply = replyUrl(row.email);
  return <Mailbox unread={result.unread}>
    <a className="mail-back" href={back}><ArrowLeft size={17}/>Back to messages</a>
    <h1>Message</h1>
    <section className="mail-detail">
      <div className="mail-meta"><h2>{row.name}</h2><Badge status={row.status}/></div>
      <div className="mail-from">{row.email}</div>
      <Received date={row.createdAt}/>
      <p className="mail-copy" dir="auto">{row.message}</p>
      {reply && <a className="button primary mail-reply" href={reply}><Reply size={18}/>Reply by email</a>}
      <MessageActions id={id} status={row.status} back={back}/>
    </section>
  </Mailbox>;
}
