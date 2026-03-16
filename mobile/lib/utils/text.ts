/**
 * Strip HTML tags and decode entities so API content is readable in the app.
 * Use for excerpts, abstracts, content, questions, answers, summaries, etc.
 */
export function stripHtml(html: string | null | undefined): string {
  if (html == null || typeof html !== "string") return "";
  let text = html
    // Remove HTML tags (including self-closing and with attributes)
    .replace(/<[^>]*>/g, " ")
    // Decode common entities
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "…")
    // Numeric entities (e.g. &#160; for nbsp, &#8217; for right single quote)
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    // Collapse multiple spaces/newlines and trim
    .replace(/\s+/g, " ")
    .trim();
  return text;
}
