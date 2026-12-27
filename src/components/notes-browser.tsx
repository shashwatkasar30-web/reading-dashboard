"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { NoteEntry } from "@/lib/server/data";
import { formatDate } from "@/lib/dates";
import { KIND_LABEL, KINDS } from "@/lib/types";

type Idea = { id: number; text: string; date: string };

const unique = (list: string[]) => [...new Set(list)].sort();

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="min-w-0">
      <span className="sr-only">{label}</span>
      <select className="input !text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{label}</option>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

export function NotesBrowser({ notes, ideas }: { notes: NoteEntry[]; ideas: Idea[] }) {
  const [view, setView] = useState<"all" | "lens">("all");
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState("");
  const [source, setSource] = useState("");
  const [month, setMonth] = useState("");

  const months = useMemo(() => unique([...notes, ...ideas].map((n) => n.date.slice(0, 7))).reverse(), [notes, ideas]);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((w) => text.toLowerCase().includes(w));

  const shown = notes.filter((n) =>
    (view === "all" || n.indianLens.trim()) &&
    (!tag || n.tags.includes(tag)) && (!kind || n.kind === kind) && (!source || n.source === source) && (!month || n.date.startsWith(month)) &&
    matches([n.title, n.source, n.takeaway, n.notes, n.highlights, n.indianLens, n.question, ...n.tags].join(" ")),
  );
  // Ideas have no tag, kind or source, so those filters hide them.
  const shownIdeas = view === "all" && !tag && !kind && !source ? ideas.filter((i) => (!month || i.date.startsWith(month)) && matches(i.text)) : [];
  const day = (d: string) => formatDate(d, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mt-4">
      <div role="group" aria-label="View" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={view === "all"} className={`btn ${view === "all" ? "btn-primary" : ""}`} onClick={() => setView("all")}>All notes</button>
        <button type="button" aria-pressed={view === "lens"} data-kind="indic" className={`btn ${view === "lens" ? "!border-kind-accent !bg-kind" : ""}`} onClick={() => setView("lens")}>
          Indian lens ({notes.filter((n) => n.indianLens.trim()).length})
        </button>
      </div>
      <input type="search" className="input mt-3" placeholder="Search your notes" aria-label="Search your notes" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Select label="Any tag" value={tag} onChange={setTag} options={unique(notes.flatMap((n) => n.tags)).map((t) => [t, t])} />
        <Select label="Any kind" value={kind} onChange={setKind} options={KINDS.map((k) => [k, KIND_LABEL[k]])} />
        <Select label="Any source" value={source} onChange={setSource} options={unique(notes.map((n) => n.source)).map((s) => [s, s])} />
        <Select label="Any month" value={month} onChange={setMonth} options={months.map((m) => [m, formatDate(`${m}-01`, { month: "long", year: "numeric" })])} />
      </div>
      <p className="mt-3 text-sm text-muted" role="status">{shown.length + shownIdeas.length} found</p>

      <ul className="mt-2 space-y-3">
        {shown.map((n) => (
          <li key={n.id} data-kind={view === "lens" ? "indic" : n.kind} className="rounded-2xl border border-line border-l-4 border-l-kind-accent bg-surface p-4">
            {view === "lens" && <p className="prose-serif mb-2">{n.indianLens}</p>}
            <Link href={`/read/${n.id}`} className="font-serif font-semibold underline">{n.title}</Link>
            <p className="text-xs text-muted">{n.source} · {KIND_LABEL[n.kind]} · {day(n.date)}{n.rating > 0 && ` · ${"★".repeat(n.rating)}`}</p>
            {view === "all" && (
              <dl className="mt-2 space-y-1.5 font-serif text-[0.95rem]">
                {([["Takeaway", n.takeaway], ["Indian lens", n.indianLens], ["Question", n.question], ["Notes", n.notes], ["Highlights", n.highlights]] as const)
                  .filter(([, v]) => v.trim())
                  .map(([label, v]) => (
                    <div key={label}>
                      <dt className="font-sans text-xs font-semibold text-muted">{label}</dt>
                      <dd className="whitespace-pre-wrap">{v}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </li>
        ))}
        {shownIdeas.map((i) => (
          <li key={`idea-${i.id}`} className="rounded-2xl border border-line bg-surface p-4">
            <Link href="/ideas" className="text-xs font-semibold text-muted underline">Idea · {day(i.date)}</Link>
            <p className="mt-1 whitespace-pre-wrap font-serif">{i.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
