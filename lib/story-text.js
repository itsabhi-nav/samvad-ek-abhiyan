// Make unusually long pasted paragraphs easier to read without changing saved content.
export function readableStoryParagraphs(paragraphs, lang) {
  if (!Array.isArray(paragraphs)) return [];
  return paragraphs.flatMap((paragraph) => {
    if (typeof paragraph !== "string" || !paragraph.trim()) return [];
    if (paragraph.length <= 700) return [paragraph];
    const sentences = typeof Intl.Segmenter === "function"
      ? Array.from(new Intl.Segmenter(lang, { granularity: "sentence" }).segment(paragraph), (part) => part.segment)
      : paragraph.match(/[^.!?।]+[.!?।]+\s*|[^.!?।]+$/gu) || [paragraph];
    const blocks = [];
    let current = "";
    for (const sentence of sentences) {
      if (current.trim() && current.length + sentence.length > 450) {
        blocks.push(current.trim());
        current = "";
      }
      current += sentence;
    }
    if (current.trim()) blocks.push(current.trim());
    return blocks;
  });
}

export function storyReadMinutes(story, lang) {
  const body = story?.body || {};
  const paragraphs = [body[lang], body.en, body.hi].find((value) => Array.isArray(value) && value.length);
  if (!paragraphs) return story?.readMins || 1;
  const words = paragraphs.join(" ").trim().split(/\s+/u).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
