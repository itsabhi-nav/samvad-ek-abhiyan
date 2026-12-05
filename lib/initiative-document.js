// Older records contain language-specific documents; newer uploads contain a URL.
export function initiativeDocument(value, lang = "en") {
  if (!value) return null;
  if (typeof value === "string") {
    try { return initiativeDocument(JSON.parse(value), lang); } catch {
      return /^(?:\/|https?:\/\/)/i.test(value) && !value.startsWith("//")
        ? { href: value } : null;
    }
  }
  if (typeof value !== "object") return null;
  const entry = value[lang] || value.en || value.hi || value;
  if (typeof entry === "string") return initiativeDocument(entry, lang);
  const document = initiativeDocument(entry?.href, lang);
  return document ? { ...document, label: entry.label || "" } : null;
}

export function initiativeDocumentUrls(value) {
  return [...new Set(["hi", "en"].map((lang) => initiativeDocument(value, lang)?.href).filter(Boolean))];
}
