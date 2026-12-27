import { addDays, formatDate, weekStart } from "@/lib/dates";

const WEEKS = 17;

const styles = {
  none: { background: "var(--border)" },
  read: { background: "var(--science-accent)" },
  written: { background: "var(--butter-strong)" },
  both: { background: "linear-gradient(135deg, var(--science-accent) 50%, var(--butter-strong) 50%)" },
};

export function Heatmap({ today, read, written }: { today: string; read: Map<string, number>; written: Set<string> }) {
  const start = addDays(weekStart(today), -7 * (WEEKS - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i));
  const recent = days.filter((d) => d <= today);
  const readCount = recent.filter((d) => read.has(d)).length;
  const writtenCount = recent.filter((d) => written.has(d)).length;

  return (
    <figure>
      <div
        role="img"
        aria-label={`Last ${WEEKS} weeks: read on ${readCount} days, wrote on ${writtenCount} days.`}
        className="grid max-w-md grid-flow-col grid-rows-7 gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
      >
        {days.map((d) => {
          const r = read.has(d);
          const w = written.has(d);
          const state = r && w ? "both" : r ? "read" : w ? "written" : "none";
          const text = `${formatDate(d, { day: "numeric", month: "short" })}: ${read.get(d) ?? 0} read${w ? ", wrote" : ""}`;
          return (
            <span key={d} title={text} className={`aspect-square rounded-[3px] ${d === today ? "outline outline-2 outline-offset-1 outline-ink" : ""}`}
              style={d > today ? { visibility: "hidden" } : styles[state]} />
          );
        })}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {([["read", "Read"], ["written", "Written"], ["both", "Both"], ["none", "Neither"]] as const).map(([key, label]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span className="size-3 rounded-[3px]" style={styles[key]} />
            {label}
          </span>
        ))}
        <span className="w-full">Read on {readCount} days and wrote on {writtenCount} in the last {WEEKS} weeks.</span>
      </figcaption>
    </figure>
  );
}
