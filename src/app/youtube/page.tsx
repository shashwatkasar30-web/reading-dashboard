import Link from "next/link";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { drafts, videos } from "@/lib/server/schema";
import { getSettings } from "@/lib/server/data";
import { pickVideo } from "../actions";
import { addDays, formatDate, todayIn, weekStart } from "@/lib/dates";
import { ActionButton } from "@/components/ui";
import { VideoCard } from "@/components/video-card";

export default async function YouTubePage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { timeZone, voiceLang } = await getSettings();
  const back = Math.min(52, Math.max(0, Number((await searchParams).week) || 0));
  const start = addDays(weekStart(todayIn(timeZone)), -7 * back);
  const end = addDays(start, 6);

  const posts = await db()
    .select()
    .from(drafts)
    .where(and(eq(drafts.status, "published"), gte(drafts.publishedDate, start), lte(drafts.publishedDate, end)))
    .orderBy(desc(drafts.rating), desc(drafts.publishedDate));
  const planned = await db()
    .select({ video: videos, title: drafts.title, date: drafts.date })
    .from(videos)
    .innerJoin(drafts, eq(videos.draftId, drafts.id))
    .orderBy(desc(videos.id));
  const short = (d: string) => formatDate(d, { day: "numeric", month: "short" });

  return (
    <div>
      <h1 className="title">YouTube planner</h1>
      <p className="mt-1 text-muted">Published posts from {short(start)} to {short(end)}, best rated first.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={`/youtube?week=${back + 1}`} className="btn">← Earlier week</Link>
        {back > 0 && <Link href={`/youtube?week=${back - 1}`} className="btn">Later week →</Link>}
      </div>

      {!posts.length && <p className="card mt-4">No published posts that week. Mark a draft as published and it will appear here.</p>}
      <ol className="mt-4 space-y-2">
        {posts.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <Link href={`/write/${p.id}`} className="font-serif text-lg font-semibold underline">{p.title || "Untitled post"}</Link>
              <p className="text-xs text-muted">{short(p.publishedDate)} · {p.rating ? "★".repeat(p.rating) : "Not rated"}</p>
            </div>
            {planned.some((v) => v.video.draftId === p.id)
              ? <span className="text-sm text-muted">Picked</span>
              : <ActionButton className="btn btn-primary" action={pickVideo.bind(null, p.id)}>Pick for video</ActionButton>}
          </li>
        ))}
      </ol>

      {planned.length > 0 && <h2 className="section">Videos</h2>}
      <div className="space-y-4">
        {planned.map(({ video, title }) => (
          <VideoCard key={video.id} video={video} title={title || "Untitled post"} voiceLang={voiceLang} />
        ))}
      </div>
    </div>
  );
}
