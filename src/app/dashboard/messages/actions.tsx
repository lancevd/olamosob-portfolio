"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Mail, MailOpen, Trash2 } from "lucide-react";
import type { Status } from "@/lib/messages/query";

export function DeleteNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("message-deleted")) {
        setShow(true);
        sessionStorage.removeItem("message-deleted");
      }
    } catch { /* Storage is optional. */ }
  }, []);
  return show ? <p className="mail-toast" role="status">Message deleted.</p> : null;
}

export function MessageActions({ id, status, back }: { id: string; status: Status; back: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  function change(next: Status | "delete") {
    const deleting = next === "delete";
    if (deleting && !window.confirm("Permanently delete this message? This cannot be undone.")) return;
    setError("");
    setNotice("");
    start(async () => {
      try {
        const response = await fetch("/api/admin/messages/" + id, {
          method: deleting ? "DELETE" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(deleting ? {} : { status: next }),
        });
        if (!response.ok) {
          setError(response.status === 401 ? "Sign in again to continue." :
            response.status === 404 ? "This message no longer exists." : "Could not update the message. Please retry.");
          return;
        }
        if (deleting) {
          try { sessionStorage.setItem("message-deleted", "1"); } catch { /* Storage is optional. */ }
          window.location.replace(back);
          return;
        }
        setNotice(next === "new" ? "Marked as unread." : next === "archived" ? "Message archived." :
          status === "archived" ? "Restored to inbox." : "Marked as read.");
        start(() => router.refresh());
      } catch { setError("Unable to reach the inbox. Please retry."); }
    });
  }
  return <>
    <div className="mail-actions" aria-busy={pending}>
      {status === "archived" ?
        <button disabled={pending} onClick={() => change("read")}><ArchiveRestore size={16}/>Restore to inbox</button> :
        <>
          <button disabled={pending} onClick={() => change(status === "new" ? "read" : "new")}>
            {status === "new" ? <><MailOpen size={16}/>Mark as read</> : <><Mail size={16}/>Mark as unread</>}
          </button>
          <button disabled={pending} onClick={() => change("archived")}><Archive size={16}/>Archive</button>
        </>}
      <button className="mail-delete" disabled={pending} onClick={() => change("delete")}><Trash2 size={16}/>Delete</button>
    </div>
    {(notice || pending) && <p role="status" className="mail-toast">{pending ? "Updating…" : notice}</p>}
    {error && <p role="alert" className="mail-toast">{error}</p>}
  </>;
}
