import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "./db.ts";
import { items, phaseHistory, sources } from "./schema.ts";
import { SEED_SOURCES, STORIES, STORY_SOURCE } from "./seed.ts";
import { getSettings } from "./data.ts";
import { todayIn } from "../dates.ts";
import { themesFor } from "../themes.ts";

/** Safe to run again: it creates tables and adds only what is missing. */
export async function setupDatabase() {
  await migrate(db(), { migrationsFolder: "drizzle" });
  const existing = await db().select({ id: sources.id }).from(sources).limit(1);
  // Only a brand-new database gets the starting list, so removed sources stay removed.
  if (!existing.length) {
    await db().insert(sources).values(
      SEED_SOURCES.map((s) => ({
        name: s.name, siteUrl: s.siteUrl, feedUrl: s.feedUrl, defaultKind: s.kind, fallbackMinutes: s.minutes,
        muted: s.muted ?? false, status: s.feedUrl ? ("untested" as const) : ("failed" as const), lastError: s.error ?? "",
      })),
    );
    await db().insert(sources).values({ name: STORY_SOURCE, siteUrl: "https://en.wikisource.org", defaultKind: "fiction", status: "ok", lastCount: STORIES.length });
    const [stories] = await db().select().from(sources).where(eq(sources.name, STORY_SOURCE));
    const now = new Date().toISOString();
    await db().insert(items).values(
      STORIES.map((s) => ({
        sourceId: stories.id, url: s.url, title: s.title, author: s.author, summary: `A public-domain short story by ${s.author}.`,
        readMinutes: s.minutes, readApprox: false, kind: "fiction" as const, tags: themesFor(s.title, ""), fetchedAt: now,
      })),
    );
  }
  const started = await db().select().from(phaseHistory).limit(1);
  if (!started.length) await db().insert(phaseHistory).values({ date: todayIn((await getSettings()).timeZone), phase: 1 });
}
