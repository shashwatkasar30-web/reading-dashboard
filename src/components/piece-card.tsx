import Link from "next/link";
import { swapOne } from "@/app/actions";
import type { ItemView } from "@/lib/server/data";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/types";
import { ActionButton } from "./ui";

export function PieceCard({ item, date, catchUp }: { item: ItemView; date?: string; catchUp?: boolean }) {
  const status = item.status ?? "not_started";
  return (
    <article data-kind={item.kind} className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="h-1.5 bg-kind-accent" />
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{KIND_LABEL[item.kind]}</span>
          {catchUp && <span className="text-xs text-muted">Catch-up</span>}
          {status !== "not_started" && (
            <span className="ml-auto text-xs font-medium">{status === "done" ? "✓ " : ""}{STATUS_LABEL[status]}</span>
          )}
        </div>
        <h3 className="mt-2 font-serif text-lg font-semibold leading-snug">
          <Link href={`/read/${item.id}`} className="hover:underline">{item.title}</Link>
        </h3>
        <p className="text-xs text-muted">
          {item.source}
          {item.author && ` · ${item.author}`} · {item.readApprox ? "approx. " : ""}{item.readMinutes} min
        </p>
        {item.summary && <p className="mt-2 line-clamp-3 font-serif text-[0.95rem] text-muted">{item.summary}</p>}
        {item.takeaway && <p className="mt-2 rounded-xl bg-kind px-3 py-2 text-sm">{item.takeaway}</p>}
        <div className="mt-3 flex flex-wrap items-start gap-2">
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn">Read ↗</a>
          <Link href={`/read/${item.id}`} className="btn">Notes</Link>
          {date && status !== "done" && (
            <ActionButton className="btn btn-quiet" busy="Swapping…" action={swapOne.bind(null, date, item.id)}>Swap</ActionButton>
          )}
        </div>
      </div>
    </article>
  );
}
