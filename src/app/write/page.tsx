import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { drafts } from "@/lib/server/schema";
import { getToday } from "@/lib/server/data";
import { openTodayDraft } from "../actions";
import { draftStats } from "@/lib/drafts";
import { formatDate } from "@/lib/dates";
import { ActionButton } from "@/components/ui";
import { DRAFT_STATUSES } from "@/lib/types";

export default async function WritePage() {
  const today = await getToday();
  const all = await db().select().from(drafts).orderBy(desc(drafts.date), desc(drafts.id));

  return (
    <div>
      <h1 className="title">Write</h1>
      <p className="mt-1 text-muted">Today&apos;s draft starts with your takeaways, notes and source links.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ActionButton className="btn btn-primary" busy="Opening…" action={openTodayDraft.bind(null, "note")}>Today&apos;s daily note</ActionButton>
        <ActionButton className="btn" busy="Opening…" action={openTodayDraft.bind(null, "essay")}>Today&apos;s essay</ActionButton>
        <Link href="/guide" className="btn btn-quiet">How to write</Link>
      </div>

      {!all.length && <p className="card mt-6 text-muted">No drafts yet.</p>}
      {DRAFT_STATUSES.map((status) => {
        const group = all.filter((d) => d.status === status);
        if (!group.length) return null;
        return (
          <section key={status}>
            <h2 className="section capitalize">{status}</h2>
            <ul className="space-y-2">
              {group.map((d) => (
                <li key={d.id}>
                  <Link href={`/write/${d.id}`} className="card block hover:bg-bg">
                    <span className="block font-serif text-lg font-semibold">{d.title || (d.format === "note" ? "Untitled note" : "Untitled essay")}</span>
                    <span className="text-xs text-muted">
                      {d.date === today ? "Today" : formatDate(d.date, { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                      {d.format === "note" ? "Daily note" : "Essay"} · {draftStats(d.body).words} words
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
