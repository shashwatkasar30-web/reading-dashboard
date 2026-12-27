/** Fetches the feeds by itself on the first visit of the day, so nothing has to be run by hand. */
import { after } from "next/server";
import { eq, max } from "drizzle-orm";
import { db } from "./db.ts";
import { sources } from "./schema.ts";
import { getSet } from "./sets.ts";
import { getSettings } from "./data.ts";
import { refreshAll } from "./refresh.ts";
import { todayIn } from "../dates.ts";

/** How long the first visit waits for new pieces before showing the page anyway */
const WAIT_MS = 15_000;
/** Also refresh if a long-open app has not checked for this long */
const STALE_MS = 20 * 3_600_000;

const running = globalThis as unknown as { __refresh?: Promise<unknown> };

function start() {
  return (running.__refresh ??= refreshAll()
    .catch((e) => console.warn("The daily feed refresh failed:", e instanceof Error ? e.message : e))
    .finally(() => (running.__refresh = undefined)));
}

export async function dailyRefresh(today: string) {
  const [row] = await db().select({ at: max(sources.lastFetchedAt) }).from(sources).where(eq(sources.muted, false));
  const { timeZone } = await getSettings();
  const newDay = !row.at || todayIn(timeZone, new Date(row.at)) !== today;
  if (!newDay && Date.now() - Date.parse(row.at!) < STALE_MS) return;

  const job = start();
  // Let it finish even if the page is sent first.
  after(() => job);
  // Today's set should come from today's pieces, so wait briefly if it has not been chosen yet.
  if (!(await getSet(today))) await Promise.race([job, new Promise((r) => setTimeout(r, WAIT_MS))]);
}
