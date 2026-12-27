import { addDays, weekStart, weekday } from "./dates.ts";

export type PhaseChange = { date: string; phase: number };

export const PHASE_RANGE: Record<number, { min: number; max: number }> = {
  1: { min: 1, max: 2 },
  2: { min: 2, max: 3 },
  3: { min: 3, max: 4 },
};
export const HITS_NEEDED = 5;

/** The phase in force on a date. History is in the order the changes happened. */
export function phaseOn(history: PhaseChange[], date: string): number {
  let phase = history[0]?.phase ?? 1;
  for (const change of history) if (change.date <= date) phase = change.phase;
  return phase;
}

export function isHit(doneByDate: Map<string, number>, history: PhaseChange[], date: string): boolean {
  return (doneByDate.get(date) ?? 0) >= PHASE_RANGE[phaseOn(history, date)].min;
}

/** Consecutive target days. Sunday never breaks it, and today only counts once hit. */
export function streak(doneByDate: Map<string, number>, history: PhaseChange[], today: string): number {
  let count = 0;
  let date = today;
  // 3660 days is a safety stop, far beyond any real streak
  for (let i = 0; i < 3660; i++, date = addDays(date, -1)) {
    if (isHit(doneByDate, history, date)) count++;
    else if (date !== today && weekday(date) !== 0) break;
  }
  return count;
}

export type WeekProgress = { start: string; hits: number };

export type PhaseProgress = {
  phase: number;
  target: number;
  thisWeek: WeekProgress;
  lastWeek: WeekProgress | null;
  /** Consecutive qualifying weeks ending now, capped at 2 */
  goodWeeks: number;
  canMoveUp: boolean;
};

export function phaseProgress(doneByDate: Map<string, number>, history: PhaseChange[], today: string): PhaseProgress {
  const phase = phaseOn(history, today);
  const target = PHASE_RANGE[phase].min;
  // Only days since the latest phase change count toward the next move.
  const since = history.length ? history[history.length - 1].date : "0000-00-00";

  const week = (start: string): WeekProgress => {
    let hits = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      if (d >= since && d <= today && (doneByDate.get(d) ?? 0) >= target) hits++;
    }
    return { start, hits };
  };

  const start = weekStart(today);
  const thisWeek = week(start);
  const lastStart = addDays(start, -7);
  const lastWeek = addDays(lastStart, 6) >= since ? week(lastStart) : null;
  const before = week(addDays(start, -14));

  const good = (w: WeekProgress | null) => !!w && w.hits >= HITS_NEEDED;
  let goodWeeks = 0;
  if (good(thisWeek)) goodWeeks = good(lastWeek) ? 2 : 1;
  else if (good(lastWeek)) goodWeeks = good(before) ? 2 : 1;

  return { phase, target, thisWeek, lastWeek, goodWeeks, canMoveUp: phase < 3 && goodWeeks >= 2 };
}
