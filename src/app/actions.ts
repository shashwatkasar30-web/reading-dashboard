"use server";

import { and, eq, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/server/db";
import { drafts, ideas, items, phaseHistory, readingLog, settings, sources, videos } from "@/lib/server/schema";
import { COOKIE, requireAuth, safeEqual, sessionToken } from "@/lib/server/auth";
import { getHistory, getSettings, getToday, notesForDate } from "@/lib/server/data";
import { resizeSet, swapPiece, swapSet } from "@/lib/server/sets";
import { refreshAll, refreshSource } from "@/lib/server/refresh";
import { discoverFeed } from "@/lib/server/feeds";
import { buildDraft, exportMarkdown } from "@/lib/drafts";
import { phaseOn } from "@/lib/progress";
import { tagKind } from "@/lib/tagging";
import {
  DRAFT_STATUSES, KINDS, STATUS_LABEL, VIDEO_STATUSES, VOICE_LANGS,
  type Beat, type DraftFormat, type DraftStatus, type Kind, type ReadingStatus, type Rhythm, type VideoStatus,
} from "@/lib/types";

export type Result = { ok: boolean; message?: string };

const now = () => new Date().toISOString();
const str = (v: unknown, max = 20000) => (typeof v === "string" ? v.slice(0, max) : "");
const isKind = (v: unknown): v is Kind => KINDS.includes(v as Kind);
const isFormat = (v: unknown): v is DraftFormat => v === "note" || v === "essay";
const clampRating = (n: unknown) => Math.min(5, Math.max(0, Math.round(Number(n) || 0)));
const refreshPages = () => revalidatePath("/", "layout");

/* ---------- Signing in ---------- */

export async function login(_: Result, form: FormData): Promise<Result> {
  const passcode = process.env.APP_PASSCODE;
  if (!passcode) return { ok: false, message: "No passcode is set. Add APP_PASSCODE to the settings of your host." };
  if (!safeEqual(sessionToken(str(form.get("passcode"), 200)), sessionToken(passcode))) {
    await new Promise((r) => setTimeout(r, 1500)); // slows down guessing
    return { ok: false, message: "That passcode did not match." };
  }
  (await cookies()).set(COOKIE, sessionToken(passcode), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, path: "/", maxAge: 60 * 60 * 24 * 365,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}

/* ---------- Reading ---------- */

export type LogPatch = Partial<{
  status: ReadingStatus; takeaway: string; notes: string; highlights: string; indianLens: string; question: string; rating: number; minutes: number;
}>;

export async function saveLog(itemId: number, patch: LogPatch): Promise<Result> {
  await requireAuth();
  const [old] = await db().select().from(readingLog).where(eq(readingLog.itemId, itemId));
  const next = {
    status: patch.status && patch.status in STATUS_LABEL ? patch.status : (old?.status ?? "not_started"),
    takeaway: patch.takeaway !== undefined ? str(patch.takeaway, 280).replace(/\s*\n\s*/g, " ") : (old?.takeaway ?? ""),
    notes: patch.notes !== undefined ? str(patch.notes) : (old?.notes ?? ""),
    highlights: patch.highlights !== undefined ? str(patch.highlights, 1200) : (old?.highlights ?? ""),
    indianLens: patch.indianLens !== undefined ? str(patch.indianLens, 4000) : (old?.indianLens ?? ""),
    question: patch.question !== undefined ? str(patch.question, 2000) : (old?.question ?? ""),
    rating: patch.rating !== undefined ? clampRating(patch.rating) : (old?.rating ?? 0),
    seconds: patch.minutes !== undefined ? Math.max(0, Math.min(6000, Number(patch.minutes) || 0)) * 60 : (old?.seconds ?? 0),
    doneDate: old?.doneDate ?? "",
    updatedAt: now(),
  };
  let message: string | undefined;
  if (next.status === "done" && !next.takeaway.trim()) {
    next.status = old?.status === "done" || !old ? "reading" : old.status;
    message = "Write a one-line takeaway to mark this done.";
  }
  if (next.status !== "done") next.doneDate = "";
  else if (!next.doneDate) next.doneDate = await getToday();
  await db().insert(readingLog).values({ itemId, ...next }).onConflictDoUpdate({ target: readingLog.itemId, set: next });
  refreshPages();
  return { ok: !message, message };
}

export async function addSeconds(itemId: number, seconds: number) {
  await requireAuth();
  const add = Math.max(0, Math.min(4 * 3600, Math.round(seconds)));
  if (!add) return;
  const [old] = await db().select().from(readingLog).where(eq(readingLog.itemId, itemId));
  if (old) await db().update(readingLog).set({ seconds: old.seconds + add, updatedAt: now() }).where(eq(readingLog.itemId, itemId));
  else await db().insert(readingLog).values({ itemId, status: "reading", seconds: add, updatedAt: now() });
  refreshPages();
}

export async function swapOne(date: string, itemId: number): Promise<Result> {
  await requireAuth();
  const ok = await swapPiece(date, itemId);
  refreshPages();
  return { ok, message: ok ? undefined : "No other unread piece of this kind yet. Try refreshing the feeds." };
}

export async function swapAll(date: string): Promise<Result> {
  await requireAuth();
  const ok = await swapSet(date);
  refreshPages();
  return { ok, message: ok ? undefined : "Nothing left to swap." };
}

export async function changePhase(phase: number): Promise<Result> {
  await requireAuth();
  if (![1, 2, 3].includes(phase)) return { ok: false };
  const today = await getToday();
  if (phaseOn(await getHistory(), today) === phase) return { ok: true };
  await db().insert(phaseHistory).values({ date: today, phase });
  await resizeSet(today);
  refreshPages();
  return { ok: true, message: `You are now in phase ${phase}.` };
}

/* ---------- Writing ---------- */

async function insertDraft(format: DraftFormat, date: string, seed = "") {
  const body = buildDraft(format, await notesForDate(date), seed);
  const [row] = await db()
    .insert(drafts)
    .values({ date, format, body, pristine: !seed, updatedAt: now() })
    .returning({ id: drafts.id });
  return row.id;
}

/** Opens today's draft in this format, creating it from today's notes if needed. */
export async function openTodayDraft(format: DraftFormat) {
  await requireAuth();
  if (!isFormat(format)) return;
  const today = await getToday();
  const [found] = await db().select({ id: drafts.id }).from(drafts).where(and(eq(drafts.date, today), eq(drafts.format, format)));
  const id = found?.id ?? (await insertDraft(format, today));
  refreshPages();
  redirect(`/write/${id}`);
}

export async function saveDraft(id: number, patch: { title?: string; body?: string }): Promise<Result> {
  await requireAuth();
  const [old] = await db().select().from(drafts).where(eq(drafts.id, id));
  if (!old) return { ok: false, message: "This draft no longer exists." };
  const title = patch.title !== undefined ? str(patch.title, 300) : old.title;
  const body = patch.body !== undefined ? str(patch.body, 200000) : old.body;
  const changed = body !== old.body || title !== old.title;
  await db()
    .update(drafts)
    .set({
      title, body, updatedAt: now(),
      pristine: old.pristine && body === old.body,
      status: changed && old.status === "idea" ? "drafting" : old.status,
    })
    .where(eq(drafts.id, id));
  return { ok: true };
}

export async function setDraftMeta(id: number, patch: { status?: DraftStatus; substackUrl?: string; rating?: number; format?: DraftFormat }): Promise<Result> {
  await requireAuth();
  const [old] = await db().select().from(drafts).where(eq(drafts.id, id));
  if (!old) return { ok: false, message: "This draft no longer exists." };
  const set: Partial<typeof old> = { updatedAt: now() };
  if (patch.status && DRAFT_STATUSES.includes(patch.status)) {
    set.status = patch.status;
    set.publishedDate = patch.status === "published" ? old.publishedDate || (await getToday()) : "";
  }
  if (patch.substackUrl !== undefined) {
    const url = str(patch.substackUrl, 500).trim();
    if (url && !/^https?:\/\//i.test(url)) return { ok: false, message: "Paste the full web address, starting with https://" };
    set.substackUrl = url;
  }
  if (patch.rating !== undefined) set.rating = clampRating(patch.rating);
  if (isFormat(patch.format) && patch.format !== old.format) {
    set.format = patch.format;
    if (old.pristine) set.body = buildDraft(patch.format, await notesForDate(old.date));
  }
  await db().update(drafts).set(set).where(eq(drafts.id, id));
  refreshPages();
  return { ok: true };
}

export async function deleteDraft(id: number) {
  await requireAuth();
  await db().delete(drafts).where(eq(drafts.id, id));
  refreshPages();
  redirect("/write");
}

/* ---------- Brainstorm ---------- */

export async function addIdea(text: string): Promise<Result> {
  await requireAuth();
  const value = str(text).trim();
  if (!value) return { ok: false, message: "Write or say something first." };
  await db().insert(ideas).values({ text: value, date: await getToday(), updatedAt: now() });
  refreshPages();
  return { ok: true };
}

export async function saveIdea(id: number, text: string): Promise<Result> {
  await requireAuth();
  const value = str(text);
  if (!value.trim()) return { ok: false, message: "An idea cannot be empty. Delete it instead." };
  await db().update(ideas).set({ text: value, updatedAt: now() }).where(eq(ideas.id, id));
  return { ok: true };
}

export async function deleteIdea(id: number) {
  await requireAuth();
  await db().delete(ideas).where(eq(ideas.id, id));
  refreshPages();
}

export async function ideaToDraft(id: number, format: DraftFormat) {
  await requireAuth();
  const [idea] = await db().select().from(ideas).where(eq(ideas.id, id));
  if (!idea || !isFormat(format)) return;
  const draftId = idea.draftId ?? (await insertDraft(format, await getToday(), idea.text));
  await db().update(ideas).set({ draftId }).where(eq(ideas.id, id));
  refreshPages();
  redirect(`/write/${draftId}`);
}

/* ---------- YouTube ---------- */

export async function pickVideo(draftId: number) {
  await requireAuth();
  const [draft] = await db().select().from(drafts).where(eq(drafts.id, draftId));
  if (!draft) return;
  const text = exportMarkdown("", draft.body);
  const [main, sourcePart = ""] = text.split(/^## Sources[ \t]*$/m);
  const paragraphs = main.split(/\n\s*\n/).map((p) => p.replace(/^#+\s*/, "").trim()).filter(Boolean);
  const clip = (s = "") => (s.length > 400 ? s.slice(0, 400) + "…" : s);
  const links = [...new Set(text.match(/https?:\/\/[^\s)\]]+/g) ?? [])];
  const middle = paragraphs.slice(1, -1);
  const beats: Beat[] = [0, 1, 2].map((i) => ({ point: clip(middle[i]), visual: "" }));
  await db()
    .insert(videos)
    .values({
      draftId,
      hook: clip(paragraphs[0]),
      beats,
      takeaway: clip(paragraphs.length > 1 ? paragraphs.at(-1) : ""),
      sourcesText: [sourcePart.trim() || links.join("\n"), draft.substackUrl && `Full post: ${draft.substackUrl}`].filter(Boolean).join("\n"),
      updatedAt: now(),
    })
    .onConflictDoNothing();
  refreshPages();
}

export type VideoPatch = Partial<{ hook: string; beats: Beat[]; takeaway: string; viewerQuestion: string; sourcesText: string; status: VideoStatus }>;

export async function saveVideo(id: number, patch: VideoPatch): Promise<Result> {
  await requireAuth();
  const set: VideoPatch & { updatedAt: string } = { updatedAt: now() };
  for (const key of ["hook", "takeaway", "viewerQuestion", "sourcesText"] as const) if (patch[key] !== undefined) set[key] = str(patch[key]);
  if (Array.isArray(patch.beats)) set.beats = patch.beats.slice(0, 3).map((b) => ({ point: str(b.point, 4000), visual: str(b.visual, 2000) }));
  if (patch.status && VIDEO_STATUSES.includes(patch.status)) set.status = patch.status;
  await db().update(videos).set(set).where(eq(videos.id, id));
  if (patch.status) refreshPages();
  return { ok: true };
}

export async function deleteVideo(id: number) {
  await requireAuth();
  await db().delete(videos).where(eq(videos.id, id));
  refreshPages();
}

/* ---------- Sources ---------- */

export async function refreshFeeds(): Promise<Result> {
  await requireAuth();
  const results = await refreshAll();
  refreshPages();
  const added = results.reduce((n, r) => n + r.added, 0);
  const failed = results.filter((r) => !r.ok).length;
  return { ok: true, message: `${added} new pieces.${failed ? ` ${failed} feeds failed; see Sources.` : ""}` };
}

export async function addSource(_: Result, form: FormData): Promise<Result> {
  await requireAuth();
  const name = str(form.get("name"), 100).trim();
  let address = str(form.get("address"), 500).trim();
  const kind = form.get("kind");
  if (!name || !address || !isKind(kind)) return { ok: false, message: "Give a name, an address and a kind." };
  if (!/^https?:\/\//i.test(address)) address = `https://${address}`;
  const [same] = await db().select().from(sources).where(eq(sources.name, name));
  if (same && !same.removed) return { ok: false, message: "A source with that name already exists." };
  let feed;
  try {
    feed = await discoverFeed(address);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "No working feed found." };
  }
  const values = { name, siteUrl: new URL(address).origin, feedUrl: feed.feedUrl, defaultKind: kind, removed: false, muted: false };
  const [row] = same
    ? await db().update(sources).set(values).where(eq(sources.id, same.id)).returning()
    : await db().insert(sources).values(values).returning();
  const r = await refreshSource(row);
  refreshPages();
  return { ok: r.ok, message: r.ok ? `Added ${name} with ${r.added} pieces from ${feed.feedUrl}` : r.error };
}

export async function updateSource(id: number, patch: { muted?: boolean; defaultKind?: Kind; feedUrl?: string }): Promise<Result> {
  await requireAuth();
  const [source] = await db().select().from(sources).where(eq(sources.id, id));
  if (!source) return { ok: false };
  if (typeof patch.muted === "boolean") await db().update(sources).set({ muted: patch.muted }).where(eq(sources.id, id));
  if (isKind(patch.defaultKind)) {
    await db().update(sources).set({ defaultKind: patch.defaultKind }).where(eq(sources.id, id));
    for (const item of await db().select().from(items).where(eq(items.sourceId, id))) {
      await db().update(items).set({ kind: tagKind(patch.defaultKind, item.title, item.summary), aiTagged: false }).where(eq(items.id, item.id));
    }
  }
  if (patch.feedUrl !== undefined) {
    let feed;
    try {
      feed = await discoverFeed(str(patch.feedUrl, 500).trim());
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : "No working feed found." };
    }
    const [row] = await db().update(sources).set({ feedUrl: feed.feedUrl }).where(eq(sources.id, id)).returning();
    await refreshSource(row);
  }
  refreshPages();
  return { ok: true };
}

export async function testSource(id: number): Promise<Result> {
  await requireAuth();
  const [source] = await db().select().from(sources).where(eq(sources.id, id));
  if (!source?.feedUrl) return { ok: false, message: "Add a feed address first." };
  const r = await refreshSource(source);
  refreshPages();
  return { ok: r.ok, message: r.ok ? `Working. ${r.added} new pieces.` : r.error };
}

/** Removes a source. Pieces you have notes on are kept so nothing you wrote is lost. */
export async function removeSource(id: number) {
  await requireAuth();
  const noted = db().select({ id: readingLog.itemId }).from(readingLog);
  await db().delete(items).where(and(eq(items.sourceId, id), notInArray(items.id, noted)));
  const kept = await db().select({ id: items.id }).from(items).where(eq(items.sourceId, id)).limit(1);
  if (kept.length) await db().update(sources).set({ removed: true, muted: true, feedUrl: "" }).where(eq(sources.id, id));
  else await db().delete(sources).where(eq(sources.id, id));
  refreshPages();
}

/* ---------- Settings ---------- */

export async function saveSettings(patch: { timeZone?: string; voiceLang?: string; rhythm?: Rhythm }): Promise<Result> {
  await requireAuth();
  const next = await getSettings();
  if (patch.timeZone !== undefined) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: patch.timeZone });
      next.timeZone = patch.timeZone;
    } catch {
      return { ok: false, message: "That time zone name was not recognised. Example: Asia/Kolkata" };
    }
  }
  if (VOICE_LANGS.some(([code]) => code === patch.voiceLang)) next.voiceLang = patch.voiceLang!;
  if (Array.isArray(patch.rhythm) && patch.rhythm.length === 7) next.rhythm = patch.rhythm.map((day) => day.filter(isKind).slice(0, 4));
  const value = JSON.stringify(next);
  await db().insert(settings).values({ key: "app", value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  refreshPages();
  return { ok: true, message: "Saved." };
}
