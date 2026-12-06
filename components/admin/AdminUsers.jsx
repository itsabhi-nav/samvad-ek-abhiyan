"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminUsers({ users, csrf, error }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [credentials, setCredentials] = useState(null);
  async function perform(action, values = {}) {
    if (busy) return;
    if (action === "delete" && !window.confirm(`Delete ${values.username}'s access? Their active sessions will end.`)) return;
    if (action === "reset" && !window.confirm(`Reset ${values.username}'s password? Their active sessions will end.`)) return;
    setBusy(true); setMessage(""); setCredentials(null);
    try {
      const form = new FormData(); form.set("_csrf", csrf); form.set("action", action);
      for (const [key, value] of Object.entries(values)) form.set(key, value);
      const response = await fetch("/api/admin/users", { method: "POST", body: form, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Something went wrong.");
      if (result.password) setCredentials({ username: result.username, password: result.password });
      else setMessage(action === "delete" ? "Account deleted." : action === "disable" ? "Account deactivated." : "Account activated.");
      router.refresh();
    } catch (err) { setMessage(err.message || "Could not update account."); }
    finally { setBusy(false); }
  }
  return <>
    <div className="admin-head"><div><h1>Admin accounts</h1><p>Create and manage access for your team. Only the owner can manage accounts.</p></div></div>
    {error ? <div className="admin-flash admin-flash--error">Accounts are unavailable. Please try again.</div> : null}
    {message ? <div className="admin-flash" role="status">{message}</div> : null}
    {credentials ? <div className="admin-card" role="status"><h2>Share these login details securely</h2><p>This password is shown only now. If it is lost, reset it here.</p><p>Username: <strong>{credentials.username}</strong><br />Password: <strong style={{overflowWrap:"anywhere",userSelect:"all"}}>{credentials.password}</strong></p><p>Login: <a href="/admin/login">samvadabhiyaan.com/admin/login</a></p><button type="button" className="admin-btn" onClick={() => setCredentials(null)}>Done</button></div> : null}
    <section className="admin-card"><h2>Add admin</h2><p className="admin-muted">Admins have the same content access as the owner, except account management.</p><form onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const username = new FormData(form).get("username"); perform("create", { username }); form.reset(); }}><label htmlFor="new-admin-username">Username</label><div className="admin-actions"><input id="new-admin-username" name="username" required minLength={3} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,39}" autoComplete="off" placeholder="e.g. editor.name" /><button className="admin-btn admin-btn--primary" disabled={busy || error}>Create account</button></div><p className="admin-muted">A secure password will be generated for you.</p></form></section>
    <section className="admin-card"><h2>Team accounts</h2>{users.length ? users.map(user => <div key={user.id} style={{padding:"16px 0",borderBottom:"1px solid #eee"}}><p><strong>{user.username}</strong> · {user.active ? "Active" : "Inactive"}</p><div className="admin-actions"><button type="button" className="admin-btn" disabled={busy} onClick={() => perform(user.active ? "disable" : "enable", user)}>{user.active ? "Deactivate" : "Activate"}</button><button type="button" className="admin-btn" disabled={busy} onClick={() => perform("reset", user)}>Reset password</button><button type="button" className="admin-btn" disabled={busy} onClick={() => perform("delete", user)}>Delete</button></div></div>) : <p className="admin-muted">No team accounts yet.</p>}</section>
  </>;
}
