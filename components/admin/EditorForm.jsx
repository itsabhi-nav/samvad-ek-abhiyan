"use client";
import { useState } from "react";

// Validate required bilingual fields before navigation so a missing title does
// not discard everything the editor has typed.
export default function EditorForm({ children, ...props }) {
  const [uploadPending, setUploadPending] = useState(false);
  function clearBilingualError(event) {
    const group = event.target.closest("[data-required-bilingual]");
    if (group) for (const input of group.querySelectorAll("input, textarea")) input.setCustomValidity("");
  }

  function validate(event) {
    if (event.currentTarget.querySelector('[data-uploading="true"]')) {
      event.preventDefault();
      setUploadPending(true);
      return;
    }
    setUploadPending(false);
    for (const group of event.currentTarget.querySelectorAll("[data-required-bilingual]")) {
      const fields = [...group.querySelectorAll("input, textarea")];
      fields.forEach((field) => field.setCustomValidity(""));
      if (fields.length && !fields.some((field) => field.value.trim())) {
        event.preventDefault();
        fields[0].setCustomValidity("Please fill in either Hindi or English.");
        fields[0].reportValidity();
        return;
      }
    }
  }

  return <form {...props} onInput={clearBilingualError} onSubmit={validate}>{children}{uploadPending && <p className="admin-flash admin-flash--error" role="alert">Please wait for the photo upload to finish, then save again.</p>}</form>;
}
