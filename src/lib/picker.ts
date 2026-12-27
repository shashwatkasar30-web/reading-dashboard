import type { Kind } from "./types.ts";

export type Candidate = { id: number; kind: Kind; sourceId: number; publishedAt: string; fetchedAt: string; tags: string[] };

export type Pick = { thread: string; note: string; itemIds: number[] };

function ageDays(c: Candidate, today: string): number {
  const when = c.publishedAt || c.fetchedAt;
  return Math.max(0, (Date.parse(today) - Date.parse(when)) / 86_400_000 || 0);
}

/** Small repeatable noise, so a swap with a new seed gives a different mix. */
function noise(id: number, seed: number): number {
  const x = Math.sin(id * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function fill(theme: string, slots: Kind[], pool: Candidate[], today: string, seed: number, taken: Candidate[]) {
  const chosen: Candidate[] = [];
  let total = 0;
  let matches = taken.filter((c) => c.tags.includes(theme)).length;
  for (const kind of slots) {
    const used = [...taken, ...chosen];
    const free = pool.filter((c) => !used.some((u) => u.id === c.id));
    const ofKind = free.filter((c) => c.kind === kind);
    // A kind with nothing new borrows from any other kind except fiction.
    const options = ofKind.length ? ofKind : free.filter((c) => c.kind !== "fiction");
    let best: Candidate | undefined;
    let bestScore = -Infinity;
    for (const c of options) {
      const rank = c.tags.indexOf(theme);
      const score =
        (rank < 0 ? 0 : 10 - rank * 2) -
        Math.min(ageDays(c, today), 60) / 15 -
        (used.some((u) => u.sourceId === c.sourceId) ? 3 : 0) +
        noise(c.id, seed) * 3;
      if (score > bestScore) [best, bestScore] = [c, score];
    }
    if (!best) continue;
    chosen.push(best);
    total += bestScore;
    if (best.tags.includes(theme)) matches++;
  }
  return { chosen, total, matches };
}

/** Choose the thread that connects the most slots, then the best piece for each slot. */
export function pickSet(slots: Kind[], pool: Candidate[], today: string, seed = 0, avoidThemes: string[] = [], fixed: Candidate[] = []): Pick {
  const themes = [...new Set(pool.flatMap((c) => c.tags))];
  let best = { theme: "", chosen: [] as Candidate[], score: -Infinity, matches: 0 };
  for (const theme of themes.length ? themes : [""]) {
    const r = fill(theme, slots, pool, today, seed, fixed);
    const score = r.matches * 100 + r.total - (avoidThemes.includes(theme) ? 150 : 0);
    if (score > best.score) best = { theme, chosen: r.chosen, score, matches: r.matches };
  }
  const n = best.chosen.length + fixed.length;
  return {
    thread: best.matches > 0 ? best.theme : "Open reading",
    note: best.matches > 1 ? `${best.matches} of ${n} pieces share this thread.` : "A loose set today. Look for your own connection.",
    itemIds: best.chosen.map((c) => c.id),
  };
}

/** The day's slot kinds: rhythm first, then extras up to the phase maximum. */
export function slotsFor(rhythm: Kind[], size: number): Kind[] {
  const slots = rhythm.slice(0, size);
  const extras: Kind[] = ["essays", "indic", "science", "industry"];
  const order = [...extras.filter((k) => !rhythm.includes(k)), ...extras];
  for (let i = 0; slots.length < size && i < order.length; i++) slots.push(order[i]);
  return slots;
}
