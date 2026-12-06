"use client";
import { useState } from "react";

export default function BroadcastButton() {
  const [pending, setPending] = useState(false);
  function confirmSend(event) {
    if (pending || !window.confirm("Send this published item again to all newsletter subscribers?")) {
      event.preventDefault();
      return;
    }
    setPending(true);
  }
  return <button className="admin-btn" type="submit" onClick={confirmSend} disabled={pending}>{pending ? "Adding to queue…" : "Send newsletter again"}</button>;
}
