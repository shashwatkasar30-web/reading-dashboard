/** Read-side queries shared by pages, actions and exports. */
import { and, asc, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { drafts, items, phaseHistory, readingLog, settings, sources } from "./schema.ts";
import { DEFAULT_SETTINGS, type Settings } from "../types.ts";
import { todayIn } from "../dates.ts";
import { draftStats, WRITTEN_WORDS, type NoteSource } from "../drafts.ts";

export async function getSettings(): Promise<Settings> {
  const [row] = await db().select().from(settings).where(eq(settings.key, "app"));
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getToday() {
  return todayIn((await getSettings()).timeZone);
}

export function getHistory() {
  return db().select().from(phaseHistory).orderBy(asc(phaseHistory.id));
}

export async function doneByDate(): Promise<Map<string, number>> {
  const rows = await db()
    .select({ date: readingLog.doneDate, n: sql<number>`count(*)` })
    .from(readingLog)
    .where(and(eq(readingLog.status, "done"), ne(readingLog.doneDate, "")))
    .groupBy(readingLog.doneDate);
  return new Map(rows.map((r) => [r.date, Number(r.n)]));
}

export async function writtenDates(): Promise<Set<string>> {
  const rows = await db().select().from(drafts);
  const dates = new Set<string>();
  for (const d of rows) {
    if (d.status === "published") dates.add(d.publishedDate || d.date);
    if (draftStats(d.body).words >= WRITTEN_WORDS) dates.add(d.date);
  }
  return dates;
}

const itemColumns = {
  id: items.id, url: items.url, title: items.title, author: items.author, publishedAt: items.publishedAt, summary: items.summary,
  readMinutes: items.readMinutes, readApprox: items.readApprox, kind: items.kind, tags: items.tags, source: sources.name,
  status: readingLog.status, takeaway: readingLog.takeaway,
};

export async function itemsByIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await db()
    .select(itemColumns)
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .leftJoin(readingLog, eq(readingLog.itemId, items.id))
    .where(inArray(items.id, ids));
  return ids.flatMap((id) => rows.filter((r) => r.id === id));
}
export type ItemView = Awaited<ReturnType<typeof itemsByIds>>[number];

export async function itemWithLog(id: number) {
  const [row] = await db()
    .select({ item: items, source: sources.name, log: readingLog })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .leftJoin(readingLog, eq(readingLog.itemId, items.id))
    .where(eq(items.id, id));
  return row;
}

/** Every piece the reader has done something with, newest first. */
export async function allNotes() {
  const rows = await db()
    .select({ item: items, source: sources.name, log: readingLog })
    .from(readingLog)
    .innerJoin(items, eq(readingLog.itemId, items.id))
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .orderBy(desc(readingLog.updatedAt));
  return rows.map(({ item, source, log }) => ({
    id: item.id, title: item.title, url: item.url, kind: item.kind, tags: item.tags, source,
    status: log.status, takeaway: log.takeaway, notes: log.notes, highlights: log.highlights, indianLens: log.indianLens,
    question: log.question, rating: log.rating, seconds: log.seconds, date: log.doneDate || log.updatedAt.slice(0, 10),
  }));
}
export type NoteEntry = Awaited<ReturnType<typeof allNotes>>[number];

const hasNotes = (n: NoteEntry) => !!(n.takeaway || n.notes || n.highlights || n.indianLens || n.question);

/** What a day's draft is pre-filled from: pieces finished or annotated that day. */
export async function notesForDate(date: string): Promise<NoteSource[]> {
  const { timeZone } = await getSettings();
  const rows = await db()
    .select({ item: items, source: sources.name, log: readingLog })
    .from(readingLog)
    .innerJoin(items, eq(readingLog.itemId, items.id))
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .orderBy(asc(readingLog.updatedAt));
  return rows
    .filter(({ log }) => (log.doneDate || todayIn(timeZone, new Date(log.updatedAt))) === date)
    .filter(({ log }) => log.status === "done" || log.takeaway || log.notes || log.highlights || log.indianLens || log.question)
    // Finished pieces first, so a daily note's single source is one you actually read.
    .sort((a, b) => Number(b.log.status === "done") - Number(a.log.status === "done"))
    .map(({ item, source, log }) => ({
      title: item.title, url: item.url, source, takeaway: log.takeaway, notes: log.notes,
      highlights: log.highlights, indianLens: log.indianLens, question: log.question,
    }));
}

export { hasNotes };
