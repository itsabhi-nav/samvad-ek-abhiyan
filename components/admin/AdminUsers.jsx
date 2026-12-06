"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminUsers({ users, csrf, error }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [username, setUsername] = useState("");
  const [credentials, setCredentials] = useState(null);
  async function perform(action, values = {}) {
    if (busy || credentials) return;
    if (action === "delete" && !window.confirm(`Delete ${values.username}'s access? Their active sessions will end.`)) return;
    if (action === "reset" && !window.confirm(`Reset ${values.username}'s password? Their active sessions will end.`)) return;
    if (action === "disable" && !window.confirm(`Deactivate ${values.username}? They will be signed out immediately.`)) return;
    setBusy(action + (values.id || "")); setMessage(null);
    try {
      const form = new FormData(); form.set("_csrf", csrf); form.set("action", action);
      for (const [key, value] of Object.entries(values)) form.set(key, value);
      const response = await fetch("/api/admin/users", { method: "POST", body: form, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Something went wrong.");
      if (result.password) { setCredentials({ username: result.username, password: result.password }); if (action === "create") setUsername(""); }
      else setMessage({ text: action === "delete" ? `${result.username}'s account was deleted.` : action === "disable" ? `${result.username}'s access is inactive.` : `${result.username}'s access is active.`, error: false });
      router.refresh();
    } catch (err) { setMessage({ text: err.message || "Could not update account.", error: true }); }
    finally { setBusy(""); }
  }
  const locked = !!busy || !!credentials;
  const active = users.filter(user => user.active).length;
  return <div className="team-page">
    <div className="admin-head team-head"><div><span className="team-eyebrow">OWNER SETTINGS</span><h1>Admin accounts</h1><p>Give your team their own login and manage access in one place.</p></div><div className="team-count"><strong>{users.length}</strong><span>{users.length === 1 ? "team account" : "team accounts"} · {active} active</span></div></div>
    {error ? <div className="admin-flash admin-flash--error" role="alert">Accounts are unavailable. Please refresh and try again.</div> : null}
    {message ? <div className={`admin-flash${message.error ? " admin-flash--error" : ""}`} role={message.error ? "alert" : "status"}>{message.text}</div> : null}
    {credentials ? <section className="team-credentials" aria-labelledby="credentials-heading" role="status"><span className="team-eyebrow">LOGIN DETAILS</span><h2 id="credentials-heading">Share these details securely</h2><p>The password is shown only once. Copy it before closing this box. If it is lost, you can reset it.</p><dl><div><dt>Username</dt><dd>{credentials.username}</dd></div><div><dt>Password</dt><dd className="team-password">{credentials.password}</dd></div><div><dt>Login page</dt><dd><a href="/admin/login" target="_blank" rel="noreferrer">samvadabhiyaan.com/admin/login ↗</a></dd></div></dl><button type="button" className="admin-btn admin-btn--primary" onClick={() => setCredentials(null)}>I have saved the password</button></section> : null}
    <div className="team-layout"><section className="admin-card team-list"><div className="team-section-head"><div><span className="team-eyebrow">YOUR TEAM</span><h2>Team accounts</h2><p className="admin-muted">Each person gets their own username and password.</p></div><span className="team-total">{users.length}</span></div>
      {users.length ? <div className="team-members">{users.map(user => <article className="team-member" key={user.id}><div className="team-member__main"><span className="team-avatar" aria-hidden="true">{user.username.slice(0, 1).toUpperCase()}</span><div className="team-member__identity"><strong>{user.username}</strong><span>Admin access</span></div><span className={`team-status ${user.active ? "is-active" : "is-inactive"}`}><span aria-hidden="true" />{user.active ? "Active" : "Inactive"}</span></div><div className="team-member__actions"><button type="button" className="admin-btn" disabled={locked} onClick={() => perform(user.active ? "disable" : "enable", { id:user.id, username:user.username })}>{busy === (user.active ? "disable" : "enable") + user.id ? "Saving…" : user.active ? "Deactivate" : "Activate"}</button><button type="button" className="admin-btn" disabled={locked} onClick={() => perform("reset", { id:user.id, username:user.username })}>{busy === "reset" + user.id ? "Resetting…" : "Reset password"}</button><button type="button" className="admin-btn team-delete" disabled={locked} onClick={() => perform("delete", { id:user.id, username:user.username })}>{busy === "delete" + user.id ? "Deleting…" : "Delete"}</button></div></article>)}</div> : <div className="team-empty"><span aria-hidden="true">+</span><strong>No team accounts yet</strong><p>Add an admin to give someone their own login. Your owner account remains separate.</p></div>}
    </section><aside><section className="admin-card team-add"><span className="team-eyebrow">ADD SOMEONE</span><h2>Create an admin</h2><p className="admin-muted">They can manage website content and operations. Only you can manage admin accounts.</p><form onSubmit={event => { event.preventDefault(); perform("create", { username }); }}><label htmlFor="new-admin-username">Username</label><input id="new-admin-username" name="username" required minLength={3} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,39}" autoComplete="off" placeholder="e.g. editor.name" value={username} onChange={event => setUsername(event.target.value)} disabled={locked || error} aria-describedby="team-username-help" /><p id="team-username-help" className="team-help">3–40 letters, numbers, dots, underscores or hyphens.</p><button className="admin-btn admin-btn--primary" disabled={locked || error}>{busy === "create" ? "Creating account…" : "Create account"}</button></form><div className="team-note"><strong>How it works</strong><p>A secure password is generated after you create the account. You can deactivate access at any time.</p></div></section></aside></div>
  </div>;
}
