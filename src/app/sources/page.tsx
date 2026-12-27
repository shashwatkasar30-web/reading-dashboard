import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { sources } from "@/lib/server/schema";
import { getSettings } from "@/lib/server/data";
import { refreshFeeds } from "../actions";
import { KIND_LABEL, KINDS } from "@/lib/types";
import { ActionButton } from "@/components/ui";
import { AddSource, SourceRow } from "@/components/sources";

export default async function SourcesPage() {
  const [{ timeZone }, list] = await Promise.all([getSettings(), db().select().from(sources).where(eq(sources.removed, false)).orderBy(asc(sources.name))]);
  const failed = list.filter((s) => s.status === "failed" && !s.muted);
  const when = (iso: string) =>
    iso ? new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso)) : "";

  return (
    <div>
      <h1 className="title">Sources</h1>
      <p className="mt-1 text-muted">
        {list.filter((s) => s.status === "ok" && !s.muted).length} working, {failed.length} failed, {list.filter((s) => s.muted).length} muted.
      </p>
      <div className="mt-3">
        <ActionButton className="btn btn-primary" busy="Fetching… about a minute" action={refreshFeeds}>Refresh all feeds</ActionButton>
      </div>
      <details className="card mt-4">
        <summary className="cursor-pointer font-medium">Add a source</summary>
        <AddSource />
      </details>
      {[...KINDS].map((kind) => {
        const group = list.filter((s) => s.defaultKind === kind);
        if (!group.length) return null;
        return (
          <section key={kind}>
            <h2 className="section">{KIND_LABEL[kind]}</h2>
            <ul className="space-y-2">
              {group.map((s) => (
                <li key={s.id}>
                  <SourceRow source={{ ...s, fetched: when(s.lastFetchedAt) }} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
