/** Building and changing the daily reading set. */
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { dailySets, items, readingLog, setSlots, sources } from "./schema.ts";
import { getHistory, getSettings } from "./data.ts";
import { claudeSet, hasClaude } from "./ai.ts";
import { pickSet, slotsFor, type Candidate, type Pick } from "../picker.ts";
import { PHASE_RANGE, phaseOn } from "../progress.ts";
import { addDays, weekday, weekStart } from "../dates.ts";
import { isNotice } from "../tagging.ts";
import type { Kind } from "../types.ts";

const FRESH_DAYS = 420;

/** Unread pieces from unmuted sources that have not been offered lately. */
async function candidates(date: string) {
  const recentlyOffered = db().select({ id: setSlots.itemId }).from(setSlots).where(gte(setSlots.date, addDays(date, -30)));
  const finished = db().select({ id: readingLog.itemId }).from(readingLog).where(inArray(readingLog.status, ["done", "skipped", "reading"]));
  const rows = await db()
    .select({ id: items.id, kind: items.kind, sourceId: items.sourceId, publishedAt: items.publishedAt, fetchedAt: items.fetchedAt, tags: items.tags, title: items.title, summary: items.summary, source: sources.name })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(and(eq(sources.muted, false), sql`${items.id} not in ${recentlyOffered}`, sql`${items.id} not in ${finished}`))
    .orderBy(desc(items.publishedAt));
  const oldest = addDays(date, -FRESH_DAYS);
  return rows.filter((r) => (!r.publishedAt || r.publishedAt >= oldest) && !isNotice(r.title));
}
type Row = Awaited<ReturnType<typeof candidates>>[number];

/** Unfinished pieces from earlier this week, for Saturday's catch-up. */
async function backlog(date: string) {
  const rows = await db()
    .select({ id: setSlots.itemId, status: readingLog.status })
    .from(setSlots)
    .leftJoin(readingLog, eq(readingLog.itemId, setSlots.itemId))
    .where(and(gte(setSlots.date, weekStart(date)), lt(setSlots.date, date), eq(setSlots.swappedOut, false)))
    .orderBy(asc(setSlots.date), asc(setSlots.position));
  return rows.filter((r) => r.status !== "done" && r.status !== "skipped").map((r) => r.id);
}

async function choose(slots: Kind[], pool: Row[], date: string, seed: number, avoid: string[], fixed: Candidate[] = [], useClaude = true): Promise<Pick> {
  if (useClaude && hasClaude() && slots.length) {
    // A shortlist per kind keeps the request small.
    const shortlist = [...new Set(slots)].flatMap((k) => pool.filter((p) => p.kind === k).slice(0, 15));
    const picked = await claudeSet(slots, shortlist.map(({ id, title, summary, source, kind }) => ({ id, title, summary, source, kind })));
    const ids = [...new Set(picked?.itemIds ?? [])].filter((id) => shortlist.some((s) => s.id === id));
    if (picked?.thread && ids.length === slots.length) return { thread: picked.thread, note: picked.note, itemIds: ids };
  }
  return pickSet(slots, pool, date, seed, avoid, fixed);
}

async function plan(date: string) {
  const [{ rhythm }, history] = await Promise.all([getSettings(), getHistory()]);
  const phase = phaseOn(history, date);
  const day = rhythm[weekday(date)] ?? [];
  const max = PHASE_RANGE[phase].max;
  return { phase, day, max };
}

export async function getSet(date: string) {
  const [set] = await db().select().from(dailySets).where(eq(dailySets.date, date));
  if (!set) return null;
  const slots = await db()
    .select()
    .from(setSlots)
    .where(and(eq(setSlots.date, date), eq(setSlots.swappedOut, false)))
    .orderBy(asc(setSlots.position));
  return { ...set, slots };
}

/** Today's set, created once per date. Rest days (an empty rhythm) get none. */
export async function ensureSet(date: string) {
  const existing = await getSet(date);
  if (existing) return existing;
  const { phase, day, max } = await plan(date);
  if (!day.length) return null;

  const isSaturdayStory = weekday(date) === 6 && day.includes("fiction");
  // Saturday: the story, then catch-up, then new pieces only if there is nothing to catch up on.
  const catchUp = isSaturdayStory ? (await backlog(date)).slice(0, max - day.length) : [];
  const slots = isSaturdayStory && catchUp.length ? day : slotsFor(day, max);

  const history = await db().select({ thread: dailySets.thread }).from(dailySets).where(lt(dailySets.date, date)).orderBy(desc(dailySets.date)).limit(2);
  const picked = await choose(slots, await candidates(date), date, 0, history.map((h) => h.thread));
  if (!picked.itemIds.length && !catchUp.length) return null;

  const rows = [
    ...picked.itemIds.map((itemId) => ({ itemId, catchUp: false })),
    ...catchUp.filter((id) => !picked.itemIds.includes(id)).map((itemId) => ({ itemId, catchUp: true })),
  ].map((r, position) => ({ ...r, date, position }));

  // Two tabs opening at once must not create two sets, so the first writer wins.
  await db().transaction(async (tx) => {
    const made = await tx
      .insert(dailySets)
      .values({ date, phase, thread: picked.thread, threadNote: picked.note, createdAt: new Date().toISOString() })
      .onConflictDoNothing()
      .returning();
    if (made.length) await tx.insert(setSlots).values(rows).onConflictDoNothing();
  });
  return getSet(date);
}

async function statusOf(ids: number[]) {
  const rows = ids.length ? await db().select().from(readingLog).where(inArray(readingLog.itemId, ids)) : [];
  return new Map(rows.map((r) => [r.itemId, r.status]));
}

async function offeredCount(date: string) {
  const [row] = await db().select({ n: sql<number>`count(*)` }).from(setSlots).where(eq(setSlots.date, date));
  return Number(row.n);
}

/** Replace one piece with another of the same kind, staying on today's thread where possible. */
export async function swapPiece(date: string, itemId: number): Promise<boolean> {
  const set = await getSet(date);
  const slot = set?.slots.find((s) => s.itemId === itemId);
  if (!set || !slot) return false;
  const [old] = await db().select().from(items).where(eq(items.id, itemId));
  const pool = (await candidates(date)).filter((c) => c.kind === old.kind);
  if (!pool.length) return false;
  const onThread = pool.filter((c) => c.tags.includes(set.thread));
  const picked = pickSet([old.kind], onThread.length ? onThread : pool, date, await offeredCount(date));
  const next = picked.itemIds[0];
  if (!next) return false;
  await db().update(setSlots).set({ swappedOut: true }).where(and(eq(setSlots.date, date), eq(setSlots.itemId, itemId)));
  await db().insert(setSlots).values({ date, itemId: next, position: slot.position });
  return true;
}

/** A new thread and new pieces. Finished or started pieces stay. */
export async function swapSet(date: string): Promise<boolean> {
  const set = await getSet(date);
  if (!set) return false;
  const status = await statusOf(set.slots.map((s) => s.itemId));
  const replace = set.slots.filter((s) => !["done", "reading"].includes(status.get(s.itemId) ?? ""));
  if (!replace.length) return false;
  const kinds = (await db().select({ id: items.id, kind: items.kind }).from(items).where(inArray(items.id, replace.map((s) => s.itemId))));
  const slots = replace.map((s) => kinds.find((k) => k.id === s.itemId)!.kind);
  const picked = await choose(slots, await candidates(date), date, await offeredCount(date), [set.thread]);
  if (!picked.itemIds.length) return false;
  await db().transaction(async (tx) => {
    for (const [i, slot] of replace.entries()) {
      const next = picked.itemIds[i];
      if (!next) break;
      await tx.update(setSlots).set({ swappedOut: true }).where(and(eq(setSlots.date, date), eq(setSlots.itemId, slot.itemId)));
      await tx.insert(setSlots).values({ date, itemId: next, position: slot.position });
    }
    await tx.update(dailySets).set({ thread: picked.thread, threadNote: picked.note }).where(eq(dailySets.date, date));
  });
  return true;
}

/** After a phase change, grow or shrink today's set. Anything already read stays. */
export async function resizeSet(date: string) {
  const set = await getSet(date);
  if (!set) return;
  const { phase, day, max } = await plan(date);
  if (set.slots.length > max) {
    const status = await statusOf(set.slots.map((s) => s.itemId));
    const untouched = set.slots.filter((s) => !status.get(s.itemId) || status.get(s.itemId) === "not_started");
    for (const s of untouched.reverse().slice(0, set.slots.length - max)) {
      await db().delete(setSlots).where(and(eq(setSlots.date, date), eq(setSlots.itemId, s.itemId)));
    }
  } else if (set.slots.length < max) {
    const have = await db().select().from(items).where(inArray(items.id, set.slots.map((s) => s.itemId)));
    const extra = slotsFor(day, max).slice(set.slots.length);
    const picked = pickSet(extra, await candidates(date), date, 1, [], have);
    const start = Math.max(-1, ...set.slots.map((s) => s.position)) + 1;
    if (picked.itemIds.length) {
      await db().insert(setSlots).values(picked.itemIds.map((itemId, i) => ({ date, itemId, position: start + i }))).onConflictDoNothing();
    }
  }
  await db().update(dailySets).set({ phase }).where(eq(dailySets.date, date));
}
