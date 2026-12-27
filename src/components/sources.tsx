"use client";

import { useActionState, useState } from "react";
import { addSource, removeSource, testSource, updateSource } from "@/app/actions";
import { KIND_LABEL, KINDS, type Kind } from "@/lib/types";
import { ActionButton } from "./ui";

const KindOptions = () => <>{KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</>;

export function AddSource() {
  const [state, action, pending] = useActionState(addSource, { ok: true });
  return (
    <form action={action} className="mt-4 space-y-3">
      <label className="block"><span className="label">Name</span><input name="name" className="input" required /></label>
      <label className="block"><span className="label">Website or feed address</span><input name="address" className="input" required placeholder="https://…" /></label>
      <label className="block"><span className="label">Kind</span><select name="kind" className="input"><KindOptions /></select></label>
      <button className="btn btn-primary" disabled={pending}>{pending ? "Finding the feed…" : "Find feed and add"}</button>
      {state.message && <p role="status" className="text-sm">{state.message}</p>}
    </form>
  );
}

type Row = {
  id: number; name: string; siteUrl: string; feedUrl: string; defaultKind: Kind; muted: boolean;
  status: "ok" | "failed" | "untested"; lastError: string; lastCount: number; fetched: string;
};

export function SourceRow({ source }: { source: Row }) {
  const [feed, setFeed] = useState("");
  const [message, setMessage] = useState("");
  const curated = !source.feedUrl && source.status === "ok";
  const badge = source.muted
    ? { text: "Muted", cls: "bg-line" }
    : source.status === "ok"
      ? { text: curated ? "Hand-picked list" : "Working", cls: "bg-[var(--industry)]" }
      : source.status === "failed"
        ? { text: "Failed", cls: "bg-[var(--fiction)]" }
        : { text: "Not tested", cls: "bg-butter" };

  return (
    <details data-kind={source.defaultKind} className="rounded-2xl border border-line border-l-4 border-l-kind-accent bg-surface p-4">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 font-medium">{source.name}</span>
        <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${badge.cls}`}>{badge.text}</span>
        {source.status === "failed" && !source.muted && <span className="w-full text-xs text-muted">{source.lastError}</span>}
      </summary>
      <div className="mt-3 space-y-3 text-sm">
        {source.siteUrl && <p><a className="underline" href={source.siteUrl} target="_blank" rel="noopener noreferrer">{source.siteUrl}</a></p>}
        {source.feedUrl && <p className="text-muted">Feed: {source.feedUrl}</p>}
        {source.fetched && <p className="text-muted">Last checked {source.fetched}, {source.lastCount} entries.</p>}
        {source.muted && source.name === "Standard Ebooks" && <p className="text-muted">Muted because this feed mostly announces whole books.</p>}
        <label className="block">
          <span className="label">Kind</span>
          <select className="input" value={source.defaultKind} onChange={async (e) => { await updateSource(source.id, { defaultKind: e.target.value as Kind }); }}>
            <KindOptions />
          </select>
        </label>
        {!curated && (
          <form className="flex flex-wrap gap-2" onSubmit={async (e) => {
            e.preventDefault();
            setMessage("Checking…");
            const r = await updateSource(source.id, { feedUrl: feed });
            setMessage(r.message ?? "Feed saved and working.");
          }}>
            <input className="input !w-auto flex-1" aria-label={`New feed address for ${source.name}`} placeholder="Fix: paste a new feed address" value={feed} onChange={(e) => setFeed(e.target.value)} />
            <button className="btn" disabled={!feed.trim()}>Save</button>
            {message && <p role="status" className="w-full text-xs text-muted">{message}</p>}
          </form>
        )}
        <div className="flex flex-wrap items-start gap-2">
          {source.feedUrl && <ActionButton className="btn" busy="Testing…" action={() => testSource(source.id)}>Test now</ActionButton>}
          <ActionButton className="btn" action={() => updateSource(source.id, { muted: !source.muted })}>{source.muted ? "Unmute" : "Mute"}</ActionButton>
          <ActionButton className="btn btn-quiet" confirmText={`Remove ${source.name}? Pieces you have notes on are kept.`} action={() => removeSource(source.id)}>Remove</ActionButton>
        </div>
      </div>
    </details>
  );
}
