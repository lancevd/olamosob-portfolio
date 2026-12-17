import { Sidebar } from "../sidebar";
import type { Status } from "@/lib/messages/query";

export function Mailbox({ unread, children }: { unread: number; children: React.ReactNode }) {
  return <div className="desk-home">
    <Sidebar current="Messages" unread={unread} />
    <div className="desk-body inbox" id="content" tabIndex={-1}>{children}</div>
  </div>;
}

export function Badge({ status }: { status: Status }) {
  return <span className={"mail-state mail-" + status}>
    {status === "new" ? "Unread" : status === "read" ? "Read" : "Archived"}
  </span>;
}

const timestamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short",
});

export function Received({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()}>{timestamp.format(date)} WAT</time>;
}
