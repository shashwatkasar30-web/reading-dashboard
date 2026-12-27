import Link from "next/link";
import { notFound } from "next/navigation";
import { getSettings, itemWithLog } from "@/lib/server/data";
import { KIND_LABEL } from "@/lib/types";
import { formatDate } from "@/lib/dates";
import { ReadingForm } from "@/components/reading";

export default async function PiecePage({ params }: { params: Promise<{ id: string }> }) {
  const row = await itemWithLog(Number((await params).id));
  if (!row) notFound();
  const { item, source, log } = row;
  const { voiceLang } = await getSettings();

  return (
    <div>
      <Link href="/" className="text-sm text-muted underline">← Today</Link>
      <header data-kind={item.kind} className="mt-3 rounded-2xl border border-line bg-kind p-4 sm:p-6">
        <p className="text-xs font-medium">{KIND_LABEL[item.kind]}</p>
        <h1 className="title mt-1">{item.title}</h1>
        <p className="mt-1 text-sm">
          {source}
          {item.author && ` · ${item.author}`}
          {item.publishedAt && ` · ${formatDate(item.publishedAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}`}
          {` · ${item.readApprox ? "approx. " : ""}${item.readMinutes} min`}
        </p>
        {item.summary && <p className="prose-serif mt-3">{item.summary}</p>}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-4">Read at the source ↗</a>
      </header>
      <div className="mt-5">
        <ReadingForm
          key={item.id}
          itemId={item.id}
          voiceLang={voiceLang}
          status={log?.status ?? "not_started"}
          rating={log?.rating ?? 0}
          seconds={log?.seconds ?? 0}
          initial={{
            takeaway: log?.takeaway ?? "", notes: log?.notes ?? "", highlights: log?.highlights ?? "",
            indianLens: log?.indianLens ?? "", question: log?.question ?? "",
          }}
        />
      </div>
    </div>
  );
}
