/** Case cards: up to two a week, built from industry pieces in the feeds. */
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "./db.ts";
import { cases, items, sources } from "./schema.ts";
import { claudeCase } from "./ai.ts";
import { matcher } from "../themes.ts";
import { isNotice } from "../tagging.ts";
import { addDays, weekday, weekStart } from "../dates.ts";

const TOPICS: { question: string; words: string[] }[] = [
  { question: "Why is green hydrogen still expensive?", words: ["hydrogen", "electrolyser", "electrolyzer"] },
  { question: "What decides how fast batteries get cheaper?", words: ["battery", "batteries", "lithium", "sodium-ion", "storage"] },
  { question: "How do satellite launches get financed?", words: ["satellite", "launch", "rocket", "orbit", "spacex", "isro", "space economy"] },
  { question: "What does it really cost to run AI?", words: ["ai", "artificial intelligence", "data center", "data centre", "gpu"] },
  { question: "What stops cheap solar and wind from reaching the grid?", words: ["solar", "wind", "grid", "transmission", "renewable"] },
  { question: "Who controls the chip supply chain, and why does it matter?", words: ["chip", "semiconductor", "foundry", "fab"] },
  { question: "Who pays for the shift away from fossil fuels?", words: ["climate finance", "investment", "funding", "subsidy", "carbon price", "emission"] },
  { question: "What makes electric vehicles win or stall in a market?", words: ["electric vehicle", "ev", "charging", "automaker"] },
];

const PROMPTS = [
  "Who pays today, who benefits, and when does the money come back?",
  "Which single number would have to change for the answer to change? Find it in the readings.",
  "What would this look like in India, and which older idea or institution helps you see it?",
];

type Row = { id: number; title: string; summary: string; source: string };

export function templateCase(pool: Row[], used: string[]) {
  const scored = TOPICS.map((topic) => {
    const re = matcher(topic.words);
    // A title match counts for more than a passing mention in a summary.
    const hits = pool
      .map((row) => ({ row, score: (row.title.match(re)?.length ?? 0) * 3 + (row.summary.match(re)?.length ?? 0) }))
      .filter((h) => h.score >= 2)
      .sort((a, b) => b.score - a.score);
    return { topic, hits };
  })
    .filter((t) => t.hits.length >= 2)
    .sort((a, b) => Number(used.includes(a.topic.question)) - Number(used.includes(b.topic.question)) || b.hits.length - a.hits.length);
  const best = scored[0];
  if (!best) return null;
  // The strongest piece first, then different publications where possible.
  const ranked = best.hits.map((h) => h.row);
  const firstPerSource = ranked.filter((row, i) => ranked.findIndex((r) => r.source === row.source) === i);
  const picked = [...firstPerSource, ...ranked.filter((r) => !firstPerSource.includes(r))].slice(0, 3);
  return {
    question: best.topic.question,
    brief: `${best.hits.length} recent pieces in your feeds touch on this question. Start with "${picked[0].title}" from ${picked[0].source}, then compare it with the other readings below. Read for the numbers: what costs what, who is paying, and what has changed lately.`,
    prompts: PROMPTS,
    itemIds: picked.map((p) => p.id),
  };
}

/** Creates today's card on a day whose rhythm includes an industry case. */
export async function ensureCase(date: string, rhythmToday: string[]) {
  const [existing] = await db().select().from(cases).where(eq(cases.date, date));
  if (existing) return existing;
  if (weekday(date) === 0 || !rhythmToday.includes("industry")) return null;
  const thisWeek = await db().select().from(cases).where(and(gte(cases.date, weekStart(date)), lte(cases.date, date)));
  if (thisWeek.length >= 2) return null;

  const recent = await db()
    .select({ id: items.id, title: items.title, summary: items.summary, source: sources.name, kind: items.kind })
    .from(items)
    .innerJoin(sources, eq(items.sourceId, sources.id))
    .where(and(eq(items.kind, "industry"), eq(sources.muted, false), sql`(${items.publishedAt} = '' or ${items.publishedAt} >= ${addDays(date, -45)})`))
    .orderBy(desc(items.publishedAt))
    .limit(150);
  const pool = recent.filter((p) => !isNotice(p.title));
  const used = (await db().select({ q: cases.question }).from(cases).orderBy(desc(cases.date)).limit(5)).map((c) => c.q);

  const ai = await claudeCase(pool.slice(0, 40));
  const aiIds = ai?.itemIds.filter((id) => pool.some((p) => p.id === id)).slice(0, 3) ?? [];
  const card = ai && aiIds.length >= 2 && ai.prompts.length >= 3
    ? { ...ai, prompts: ai.prompts.slice(0, 3), itemIds: aiIds, byClaude: true }
    : templateCase(pool, used);
  if (!card) return null;
  await db().insert(cases).values({ date, byClaude: false, ...card }).onConflictDoNothing();
  const [made] = await db().select().from(cases).where(eq(cases.date, date));
  return made;
}
