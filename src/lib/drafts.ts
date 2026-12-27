import { countWords, WPM } from "./reading-time.ts";
import type { DraftFormat } from "./types.ts";

/** Everything below this line is private working material and is never copied. */
export const NOTES_MARKER = "=== My notes (not copied to Substack) ===";

export const ESSAY_PROMPTS = [
  "Hook: a concrete question, scene or surprising fact. No throat-clearing.",
  "The idea, plainly: explain it the way you'd explain it to a smart friend over chai.",
  "The second lens: how an Indian tradition, or a different field, sees the same thing.",
  "A real example or case: numbers, a company, a place.",
  "So what: why it matters to the reader now.",
];

export type NoteSource = {
  title: string; url: string; source: string;
  takeaway: string; notes: string; highlights: string; indianLens: string; question: string;
};

export function sourceLines(list: NoteSource[]): string {
  return list
    .map((s) => `- [${s.title.replace(/[[\]]/g, "")}](${s.url.replace(/\(/g, "%28").replace(/\)/g, "%29")}) (${s.source})`)
    .join("\n");
}

export function notesBlock(list: NoteSource[]): string {
  return list
    .map((s) => {
      const lines = [`• ${s.title}`];
      if (s.takeaway) lines.push(`  Takeaway: ${s.takeaway}`);
      if (s.indianLens) lines.push(`  Indian lens: ${s.indianLens}`);
      if (s.question) lines.push(`  Question: ${s.question}`);
      if (s.notes) lines.push(`  Notes: ${s.notes}`);
      if (s.highlights) lines.push(`  Highlights: ${s.highlights}`);
      return lines.join("\n");
    })
    .join("\n\n");
}

export function buildDraft(format: DraftFormat, list: NoteSource[], seedText = ""): string {
  const prompts =
    format === "essay"
      ? ESSAY_PROMPTS.map((p, i) => `[${i + 1}. ${p}]`).join("\n\n\n")
      : "[Daily note, 300 to 500 words: one idea, explained plainly, with one source. Delete these bracketed lines as you go.]";
  // A daily note carries one source; the rest stay available in the notes below.
  const used = format === "note" ? list.slice(0, 1) : list;
  const parts = [prompts + "\n"];
  if (seedText) parts.push(seedText + "\n");
  parts.push(`## Sources\n\n${sourceLines(used)}`.trimEnd() + "\n");
  if (list.length) parts.push(`${NOTES_MARKER}\n\n${notesBlock(list)}\n`);
  return parts.join("\n");
}

/** Clean Markdown for publishing: no prompts, no private notes, no empty Sources heading. */
export function exportMarkdown(title: string, body: string): string {
  let text = body.replace(/\r\n/g, "\n").split(NOTES_MARKER)[0];
  // A prompt is a whole line wrapped in [ ] such as [1. Hook: ...]. Links have (url) after the bracket, so they stay.
  text = text.replace(/^[ \t]*\[(?:\d\. |Daily note)[^\]\n]*\][ \t]*$/gm, "");
  text = text.replace(/\n{3,}/g, "\n\n").trim().replace(/(^|\n)## Sources$/, "").trim();
  return title.trim() ? `# ${title.trim()}\n\n${text}\n` : `${text}\n`;
}

/** Words the reader will see, not counting prompts, notes, the sources list or link addresses. */
export function draftStats(body: string): { words: number; minutes: number } {
  const text = exportMarkdown("", body).split(/^## Sources[ \t]*$/m)[0].replace(/\]\([^)]*\)/g, "]");
  const words = countWords(text);
  return { words, minutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / WPM)) };
}

export const WORD_RANGE: Record<DraftFormat, [number, number]> = { note: [300, 500], essay: [800, 1500] };

/** A day counts as written at 100 words or once published. */
export const WRITTEN_WORDS = 100;
