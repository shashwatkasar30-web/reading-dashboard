"use client";

import { marked } from "marked";
import { useState } from "react";
import { deleteDraft, saveDraft, setDraftMeta } from "@/app/actions";
import { draftStats, exportMarkdown, NOTES_MARKER, WORD_RANGE } from "@/lib/drafts";
import { DRAFT_STATUSES, type DraftFormat, type DraftStatus } from "@/lib/types";
import { saveLabel, useAutosave } from "./autosave";
import { Field } from "./field";
import { ActionButton, CopyButton, Rating } from "./ui";
import { VoiceLang } from "./voice";

export type EditorDraft = { id: number; format: DraftFormat; title: string; body: string; status: DraftStatus; rating: number; substackUrl: string };

export function Editor({ draft, latestNotes, voiceLang }: { draft: EditorDraft; latestNotes: string; voiceLang: string }) {
  const text = useAutosave(`draft:${draft.id}`, { title: draft.title, body: draft.body }, (v) => saveDraft(draft.id, v));
  const [url, setUrl] = useState(draft.substackUrl);
  const [status, setStatus] = useState(draft.status);
  const [rating, setRating] = useState(draft.rating);
  const [notice, setNotice] = useState("");
  const { words, minutes } = draftStats(text.value.body);
  const [min, max] = WORD_RANGE[draft.format];

  async function meta(patch: Parameters<typeof setDraftMeta>[1]) {
    try {
      await text.flush();
      const result = await setDraftMeta(draft.id, patch);
      setNotice(result.message ?? "");
      return result.ok;
    } catch {
      setNotice("Not saved. Check your connection.");
      return false;
    }
  }

  function pullNotes() {
    if (!latestNotes) return setNotice("No notes for this day yet.");
    const above = text.value.body.split(NOTES_MARKER)[0].trimEnd();
    text.update({ body: `${above}\n\n${NOTES_MARKER}\n\n${latestNotes}\n` });
    setNotice("Notes updated at the bottom of the draft.");
  }

  const copy = () => {
    const markdown = exportMarkdown(text.value.title, text.value.body);
    // Raw HTML typed into a draft is shown as text, never run.
    const html = marked.parse(markdown.replace(/</g, "&lt;"), { async: false });
    return { plain: markdown, html };
  };

  return (
    <VoiceLang.Provider value={voiceLang}>
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Format">
          {(["note", "essay"] as const).map((f) => (
            <ActionButton key={f} className={`btn ${draft.format === f ? "btn-primary" : ""}`} disabled={draft.format === f}
              action={async () => {
                await text.flush();
                await setDraftMeta(draft.id, { format: f });
                // The editor reloads so a fresh template shows.
                window.location.reload();
              }}>
              {f === "note" ? "Daily note" : "Essay"}
            </ActionButton>
          ))}
        </div>

        <section className="card space-y-4">
          <Field label="Title" single maxLength={300} serif value={text.value.title} onChange={(title) => text.update({ title })}
            onBlur={text.flush} placeholder="One idea, in one line" />
          <Field label="Draft" rows={18} serif value={text.value.body} onChange={(body) => text.update({ body })} onBlur={text.flush}
            hint="Lines in [brackets] and your notes are left out when copied." />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
            <span className="tabular-nums">
              <strong>{words}</strong> words · {minutes} min read
              <span className="text-muted"> · aim {min} to {max}</span>
            </span>
            <span role="status" className="text-xs text-muted">{saveLabel(text.state)} {text.state === "error" && text.message}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton className="btn btn-primary" text={copy}>Copy for Substack</CopyButton>
            <button type="button" className="btn" onClick={pullNotes}>Pull in latest notes</button>
          </div>
        </section>

        <section className="card space-y-4">
          <div>
            <span className="label" id="stage">Stage</span>
            <div role="group" aria-labelledby="stage" className="grid grid-cols-3 gap-2">
              {DRAFT_STATUSES.map((s) => (
                <button key={s} type="button" aria-pressed={status === s} className={`btn capitalize ${status === s ? "btn-primary" : ""}`}
                  onClick={async () => (await meta({ status: s })) && setStatus(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="label">Substack address</span>
            <input className="input" type="url" value={url} placeholder="https://yourname.substack.com/p/…" onChange={(e) => setUrl(e.target.value)}
              onBlur={() => meta({ substackUrl: url })} />
          </label>
          <div>
            <span className="label">How good is this post? (ranks it for YouTube)</span>
            <Rating label="Post rating" value={rating} onChange={(n) => { setRating(n); meta({ rating: n }); }} />
          </div>
          {notice && <p role="status" className="text-sm">{notice}</p>}
        </section>

        <ActionButton className="btn btn-quiet" confirmText="Delete this draft for good? This cannot be undone."
          action={async () => {
            localStorage.removeItem(`unsaved:draft:${draft.id}`);
            await deleteDraft(draft.id);
          }}>
          Delete draft
        </ActionButton>
      </div>
    </VoiceLang.Provider>
  );
}
