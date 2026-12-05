"use client";

// Validate required bilingual fields before navigation so a missing title does
// not discard everything the editor has typed.
export default function EditorForm({ children, ...props }) {
  function clearBilingualError(event) {
    const group = event.target.closest("[data-required-bilingual]");
    if (group) for (const input of group.querySelectorAll("input, textarea")) input.setCustomValidity("");
  }

  function validate(event) {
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

  return <form {...props} onInput={clearBilingualError} onSubmit={validate}>{children}</form>;
}
