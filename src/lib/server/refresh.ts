import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { items, readingLog, setSlots, sources } from "./schema.ts";
import { readFeed } from "./feeds.ts";
import { claudeTag, hasClaude } from "./ai.ts";
import { readingTime, shortSummary } from "../reading-time.ts";
import { tagKind } from "../tagging.ts";
import { themesFor } from "../themes.ts";

const PER_FEED = 30;
const KEEP_DAYS = 400;

type Source = typeof sources.$inferSelect;

export async function refreshSource(source: Source): Promise<{ name: string; ok: boolean; added: number; error?: string }> {
  const now = new Date().toISOString();
  try {
    const entries = (await readFeed(source.feedUrl)).slice(0, PER_FEED);
    if (!entries.length) throw new Error("The feed opened but had no readable entries");
    const rows = entries.map((e) => {
      const summary = shortSummary(e.summary);
      const time = readingTime(e.body, source.fallbackMinutes);
      return {
        sourceId: source.id,
        url: e.url,
        title: e.title.slice(0, 300),
        author: e.author,
        publishedAt: e.publishedAt,
        summary,
        readMinutes: time.minutes,
        readApprox: time.approx,
        kind: tagKind(source.defaultKind, e.title, summary),
        tags: themesFor(e.title, summary),
        fetchedAt: now,
      };
    });
    const added = await db().insert(items).values(rows).onConflictDoNothing({ target: items.url }).returning({ id: items.id });
    await db().update(sources).set({ status: "ok", lastError: "", lastFetchedAt: now, lastCount: entries.length }).where(eq(sources.id, source.id));
    return { name: source.name, ok: true, added: added.length };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    await db().update(sources).set({ status: "failed", lastError: error.slice(0, 300), lastFetchedAt: now }).where(eq(sources.id, source.id));
    return { name: source.name, ok: false, added: 0, error };
  }
}

/** Ask Claude to re-tag recent pieces it has not seen. Does nothing without an API key. */
async function tagWithClaude() {
  if (!hasClaude()) return;
  const rows = await db()
    .select({ id: items.id, title: items.title, summary: items.summary, kind: items.kind, source: sources.name, sourceKind: sources.defaultKind })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(and(eq(items.aiTagged, false), eq(sources.muted, false)))
    .orderBy(sql`${items.publishedAt} desc`)
    .limit(100);
  for (let i = 0; i < rows.length; i += 25) {
    const batch = rows.slice(i, i + 25);
    const tagged = await claudeTag(batch.map(({ sourceKind: _, ...r }) => r));
    if (!tagged) return;
    for (const t of tagged) {
      const row = batch.find((r) => r.id === t.id);
      if (!row) continue;
      await db()
        .update(items)
        .set({ kind: row.sourceKind === "fiction" ? "fiction" : t.kind, tags: t.themes.slice(0, 3), aiTagged: true })
        .where(eq(items.id, t.id));
    }
  }
}

/** Drop old pieces that were never opened or offered, to keep the database small. */
async function prune() {
  const cutoff = new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();
  const keep = [
    ...(await db().select({ id: readingLog.itemId }).from(readingLog)),
    ...(await db().select({ id: setSlots.itemId }).from(setSlots)),
  ].map((r) => r.id);
  const old = await db().select({ id: items.id }).from(items).where(lt(items.fetchedAt, cutoff));
  const ids = old.map((r) => r.id).filter((id) => !keep.includes(id));
  for (let i = 0; i < ids.length; i += 200) await db().delete(items).where(inArray(items.id, ids.slice(i, i + 200)));
}

export async function refreshAll() {
  const queue = (await db().select().from(sources).where(eq(sources.muted, false))).filter((s) => s.feedUrl);
  const results: Awaited<ReturnType<typeof refreshSource>>[] = [];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let s = queue.shift(); s; s = queue.shift()) results.push(await refreshSource(s));
    }),
  );
  await prune();
  await tagWithClaude();
  return results;
}
