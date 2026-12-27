import { index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { Beat, DraftFormat, DraftStatus, Kind, ReadingStatus, VideoStatus } from "../types.ts";

const id = () => integer("id").primaryKey({ autoIncrement: true });

export const sources = sqliteTable("sources", {
  id: id(),
  name: text("name").notNull().unique(),
  siteUrl: text("site_url").notNull().default(""),
  feedUrl: text("feed_url").notNull().default(""),
  defaultKind: text("default_kind").$type<Kind>().notNull(),
  muted: integer("muted", { mode: "boolean" }).notNull().default(false),
  status: text("status").$type<"ok" | "failed" | "untested">().notNull().default("untested"),
  lastError: text("last_error").notNull().default(""),
  lastFetchedAt: text("last_fetched_at").notNull().default(""),
  lastCount: integer("last_count").notNull().default(0),
  fallbackMinutes: integer("fallback_minutes").notNull().default(8),
  /** Removed by the reader, but kept because some of its pieces have notes */
  removed: integer("removed", { mode: "boolean" }).notNull().default(false),
});

export const items = sqliteTable(
  "items",
  {
    id: id(),
    sourceId: integer("source_id").notNull().references(() => sources.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    title: text("title").notNull(),
    author: text("author").notNull().default(""),
    publishedAt: text("published_at").notNull().default(""),
    summary: text("summary").notNull().default(""),
    readMinutes: integer("read_minutes").notNull(),
    readApprox: integer("read_approx", { mode: "boolean" }).notNull(),
    kind: text("kind").$type<Kind>().notNull(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
    aiTagged: integer("ai_tagged", { mode: "boolean" }).notNull().default(false),
    fetchedAt: text("fetched_at").notNull(),
  },
  (t) => [uniqueIndex("items_url").on(t.url), index("items_kind").on(t.kind)],
);

export const dailySets = sqliteTable("daily_sets", {
  date: text("date").primaryKey(),
  phase: integer("phase").notNull(),
  thread: text("thread").notNull(),
  threadNote: text("thread_note").notNull().default(""),
  createdAt: text("created_at").notNull(),
});

export const setSlots = sqliteTable(
  "set_slots",
  {
    date: text("date").notNull().references(() => dailySets.date, { onDelete: "cascade" }),
    itemId: integer("item_id").notNull().references(() => items.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    swappedOut: integer("swapped_out", { mode: "boolean" }).notNull().default(false),
    catchUp: integer("catch_up", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.date, t.itemId] })],
);

export const readingLog = sqliteTable("reading_log", {
  itemId: integer("item_id").primaryKey().references(() => items.id, { onDelete: "cascade" }),
  status: text("status").$type<ReadingStatus>().notNull().default("not_started"),
  takeaway: text("takeaway").notNull().default(""),
  notes: text("notes").notNull().default(""),
  highlights: text("highlights").notNull().default(""),
  indianLens: text("indian_lens").notNull().default(""),
  question: text("question").notNull().default(""),
  rating: integer("rating").notNull().default(0),
  seconds: integer("seconds").notNull().default(0),
  doneDate: text("done_date").notNull().default(""),
  updatedAt: text("updated_at").notNull(),
});

export const drafts = sqliteTable("drafts", {
  id: id(),
  date: text("date").notNull(),
  format: text("format").$type<DraftFormat>().notNull(),
  title: text("title").notNull().default(""),
  body: text("body").notNull().default(""),
  /** True until the writer changes the pre-filled text, so new notes can still flow in. */
  pristine: integer("pristine", { mode: "boolean" }).notNull().default(true),
  status: text("status").$type<DraftStatus>().notNull().default("idea"),
  rating: integer("rating").notNull().default(0),
  substackUrl: text("substack_url").notNull().default(""),
  publishedDate: text("published_date").notNull().default(""),
  updatedAt: text("updated_at").notNull(),
});

export const ideas = sqliteTable("ideas", {
  id: id(),
  text: text("text").notNull(),
  draftId: integer("draft_id").references(() => drafts.id, { onDelete: "set null" }),
  date: text("date").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const cases = sqliteTable("cases", {
  id: id(),
  date: text("date").notNull().unique(),
  question: text("question").notNull(),
  brief: text("brief").notNull(),
  prompts: text("prompts", { mode: "json" }).$type<string[]>().notNull(),
  itemIds: text("item_ids", { mode: "json" }).$type<number[]>().notNull(),
  byClaude: integer("by_claude", { mode: "boolean" }).notNull().default(false),
});

export const videos = sqliteTable("videos", {
  id: id(),
  draftId: integer("draft_id").notNull().unique().references(() => drafts.id, { onDelete: "cascade" }),
  hook: text("hook").notNull().default(""),
  beats: text("beats", { mode: "json" }).$type<Beat[]>().notNull(),
  takeaway: text("takeaway").notNull().default(""),
  viewerQuestion: text("viewer_question").notNull().default(""),
  sourcesText: text("sources_text").notNull().default(""),
  status: text("status").$type<VideoStatus>().notNull().default("picked"),
  updatedAt: text("updated_at").notNull(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const phaseHistory = sqliteTable("phase_history", {
  id: id(),
  date: text("date").notNull(),
  phase: integer("phase").notNull(),
});
