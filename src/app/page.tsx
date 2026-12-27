import Link from "next/link";
import { eq, max } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { sources } from "@/lib/server/schema";
import { doneByDate, getHistory, getSettings, itemsByIds, writtenDates } from "@/lib/server/data";
import { ensureSet } from "@/lib/server/sets";
import { dailyRefresh } from "@/lib/server/daily-refresh";
import { ensureCase } from "@/lib/server/cases";
import { changePhase, openTodayDraft, refreshFeeds, swapAll } from "./actions";
import { formatDate, todayIn, weekday } from "@/lib/dates";
import { HITS_NEEDED, PHASE_RANGE, phaseProgress, streak } from "@/lib/progress";
import { ActionButton } from "@/components/ui";
import { PieceCard } from "@/components/piece-card";
import { Heatmap } from "@/components/heatmap";
import { CaseCard } from "@/components/case-card";

export default async function TodayPage() {
  const settings = await getSettings();
  const today = todayIn(settings.timeZone);
  await dailyRefresh(today);
  const set = await ensureSet(today);
  const [history, done, written, card, [freshness]] = await Promise.all([
    getHistory(),
    doneByDate(),
    writtenDates(),
    ensureCase(today, settings.rhythm[weekday(today)] ?? []),
    db().select({ at: max(sources.lastFetchedAt) }).from(sources).where(eq(sources.muted, false)),
  ]);
  const progress = phaseProgress(done, history, today);
  const days = streak(done, history, today);
  const pieces = set ? await itemsByIds(set.slots.map((s) => s.itemId)) : [];
  const casePieces = card ? await itemsByIds(card.itemIds) : [];
  const doneToday = done.get(today) ?? 0;
  const restDay = !(settings.rhythm[weekday(today)] ?? []).length && !set;
  const checked = freshness.at
    ? new Intl.DateTimeFormat("en-IN", { timeZone: settings.timeZone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(freshness.at))
    : "never";

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{formatDate(today)}</p>
          <h1 className="title">{restDay ? "Planning day" : "Today's reading"}</h1>
        </div>
        <div className="rounded-2xl bg-butter px-4 py-2 text-center">
          <div className="font-serif text-2xl font-semibold tabular-nums">{days}</div>
          <div className="text-xs">day streak</div>
        </div>
      </header>

      {restDay ? (
        <section className="card mt-5">
          <p className="prose-serif">No new reading today. Look back over the week and turn your best post into a video.</p>
          <Link href="/youtube" className="btn btn-primary mt-4">Open the YouTube planner</Link>
        </section>
      ) : !set ? (
        <section className="card mt-5">
          <p>There is nothing to offer yet. Refresh the feeds, or check which sources are working.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ActionButton className="btn btn-primary" busy="Fetching…" action={refreshFeeds}>Refresh feeds</ActionButton>
            <Link href="/sources" className="btn">Sources</Link>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-5">
            <p className="text-sm text-muted">Today&apos;s thread</p>
            <h2 className="font-serif text-xl font-semibold">{set.thread}</h2>
            <p className="text-sm text-muted">{set.threadNote}</p>
            <p className="mt-2 text-sm font-medium" role="status">
              {doneToday >= progress.target ? "Target reached for today." : `${doneToday} of ${progress.target} done today.`}
            </p>
          </section>
          <ul className="mt-4 space-y-3">
            {pieces.map((p) => (
              <li key={p.id}>
                <PieceCard item={p} date={today} catchUp={set.slots.find((s) => s.itemId === p.id)?.catchUp} />
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <ActionButton className="btn" busy="Choosing…" action={swapAll.bind(null, today)}>Swap the whole set</ActionButton>
          </div>
        </>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <ActionButton className="btn btn-primary" busy="Opening…" action={openTodayDraft.bind(null, "note")}>Write today&apos;s note</ActionButton>
        <ActionButton className="btn" busy="Opening…" action={openTodayDraft.bind(null, "essay")}>Write an essay</ActionButton>
      </div>

      {card && (
        <>
          <h2 className="section">Case to think through</h2>
          <CaseCard card={card} readings={casePieces} />
        </>
      )}

      <h2 className="section">Phase</h2>
      <section className="card">
        <p className="font-serif text-lg font-semibold">
          Phase {progress.phase}: {PHASE_RANGE[progress.phase].min} to {PHASE_RANGE[progress.phase].max} pieces a day
        </p>
        <p className="text-sm text-muted">A day counts at {progress.target} {progress.target === 1 ? "piece" : "pieces"}.</p>
        {progress.phase < 3 ? (
          <>
            <div className="mt-4 space-y-3">
              {[{ label: "Last week", week: progress.lastWeek }, { label: "This week", week: progress.thisWeek }].map(({ label, week }) => (
                <div key={label}>
                  <div className="flex justify-between text-sm">
                    <span>{label}</span>
                    <span className="tabular-nums">{week?.hits ?? 0} of {HITS_NEEDED} days</span>
                  </div>
                  <div className="mt-1 grid grid-cols-5 gap-1" aria-hidden>
                    {Array.from({ length: HITS_NEEDED }, (_, i) => (
                      <span key={i} className={`h-2.5 rounded-full ${i < (week?.hits ?? 0) ? "bg-butter-strong" : "bg-line"}`} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">Two weeks in a row with {HITS_NEEDED} target days opens phase {progress.phase + 1}.</p>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">This is the fullest phase.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {progress.canMoveUp && (
            <ActionButton className="btn btn-primary" action={changePhase.bind(null, progress.phase + 1)}>Move up to phase {progress.phase + 1}</ActionButton>
          )}
          {progress.phase > 1 && (
            <ActionButton className="btn btn-quiet" action={changePhase.bind(null, progress.phase - 1)}>Switch to phase {progress.phase - 1}</ActionButton>
          )}
        </div>
      </section>

      <h2 className="section">Days read and written</h2>
      <section className="card">
        <Heatmap today={today} read={done} written={written} />
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span>Feeds last checked: {checked}. They update daily.</span>
        <ActionButton className="btn btn-quiet" busy="Fetching… about a minute" action={refreshFeeds}>Check now</ActionButton>
      </div>
    </div>
  );
}
