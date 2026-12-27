import Link from "next/link";
import type { ItemView } from "@/lib/server/data";
import { formatDate } from "@/lib/dates";
import type { cases } from "@/lib/server/schema";

export function CaseCard({ card, readings }: { card: typeof cases.$inferSelect; readings: ItemView[] }) {
  return (
    <article data-kind="industry" className="rounded-2xl border border-line bg-kind p-4 sm:p-6">
      <p className="text-xs">{formatDate(card.date, { day: "numeric", month: "short" })} · {card.byClaude ? "Brief written by Claude from feed summaries" : "Built from your feeds"}</p>
      <h3 className="mt-1 font-serif text-xl font-semibold leading-snug">{card.question}</h3>
      <p className="prose-serif mt-2">{card.brief}</p>
      <h4 className="mt-4 text-sm font-semibold">Readings</h4>
      <ul className="mt-1 space-y-2">
        {readings.map((r) => (
          <li key={r.id} className="rounded-xl bg-surface px-3 py-2 text-sm">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">{r.title}</a>
            <span className="text-muted"> · {r.source} · </span>
            <Link href={`/read/${r.id}`} className="underline">notes</Link>
          </li>
        ))}
      </ul>
      <h4 className="mt-4 text-sm font-semibold">Think it through</h4>
      <ol className="mt-1 list-decimal space-y-1 pl-5 font-serif">
        {card.prompts.map((q) => <li key={q}>{q}</li>)}
      </ol>
    </article>
  );
}
