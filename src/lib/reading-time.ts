export const WPM = 230;
/** Feeds shorter than this are teasers, so their length says nothing about the piece. */
export const FULL_TEXT_WORDS = 350;

const ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};
const safeChar = (n: number) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : " ");

export function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => safeChar(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => safeChar(Number(n)))
    .replace(/&(nbsp|amp|lt|gt|quot|apos|hellip|mdash|ndash|lsquo|rsquo|ldquo|rdquo);/g, (_, e) => ENTITIES[e])
    .replace(/\s+/g, " ")
    .trim();
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export function readingTime(feedText: string, fallbackMinutes: number): { minutes: number; approx: boolean } {
  const words = countWords(stripHtml(feedText));
  return words >= FULL_TEXT_WORDS
    ? { minutes: Math.max(1, Math.round(words / WPM)), approx: false }
    : { minutes: fallbackMinutes, approx: true };
}

/** The feed's own summary, kept short so full articles are never republished. */
export function shortSummary(raw: string, max = 300): string {
  const text = stripHtml(raw);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return cut.slice(0, space > 0 ? space : max) + "…";
}
