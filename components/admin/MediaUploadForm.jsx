"use client";
import { useState } from "react";
import { uploadAdminFile } from "@/lib/client-upload";

export default function MediaUploadForm({ csrf }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.file.files?.[0];
    if (!file) return;
    setError(""); setBusy(true);
    try {
      await uploadAdminFile(file, csrf, form.elements.title.value);
      window.location.assign('/admin/media?saved=1');
    } catch (e) {
      const messages = { 'file-type': 'Choose a JPG, PNG, WebP, GIF, AVIF or PDF file.', 'image-size': 'Photo must be under 10 MB.', 'pdf-size': 'PDF must be under 25 MB.', csrf: 'Security check failed. Refresh and try again.' };
      setError(messages[e.message] || 'Upload failed. Please try again.');
      setBusy(false);
    }
  }
  return <form action="/api/admin/upload" method="post" encType="multipart/form-data" className="admin-actions" onSubmit={submit}>
    <input type="hidden" name="_csrf" value={csrf} />
    <input type="file" name="file" accept="image/*,application/pdf" required disabled={busy} />
    <input className="admin-search" name="title" placeholder="Optional title" disabled={busy} />
    <button className="admin-btn admin-btn--primary" type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
    {error && <span className="admin-help admin-help--error" role="alert">{error}</span>}
  </form>;
}
