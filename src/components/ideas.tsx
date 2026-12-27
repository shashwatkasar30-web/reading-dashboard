"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addIdea, deleteIdea, ideaToDraft, saveIdea } from "@/app/actions";
import { formatDate } from "@/lib/dates";
import { saveLabel, useAutosave } from "./autosave";
import { Field } from "./field";
import { ActionButton } from "./ui";
import { VoiceLang } from "./voice";

const NEW_KEY = "unsaved:new-idea";

export function NewIdea({ voiceLang }: { voiceLang: string }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => setText(localStorage.getItem(NEW_KEY) ?? ""), []);
  const change = (v: string) => {
    setText(v);
    localStorage.setItem(NEW_KEY, v);
  };

  return (
    <VoiceLang.Provider value={voiceLang}>
      <section className="card space-y-3">
        <Field label="New idea" rows={4} serif value={text} onChange={change} placeholder="What if…" />
        <button type="button" className="btn btn-primary" disabled={pending || !text.trim()}
          onClick={() => start(async () => {
            try {
              const r = await addIdea(text);
              setMessage(r.message ?? "");
              if (r.ok) change("");
            } catch {
              setMessage("Not saved. Your text is kept here; try again when you are online.");
            }
          })}>
          {pending ? "Saving…" : "Save idea"}
        </button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </section>
    </VoiceLang.Provider>
  );
}

export function IdeaCard({ id, initial, date, draftId, voiceLang }: { id: number; initial: string; date: string; draftId: number | null; voiceLang: string }) {
  const idea = useAutosave(`idea:${id}`, { text: initial }, (v) => saveIdea(id, v.text));
  return (
    <VoiceLang.Provider value={voiceLang}>
      <article className="card space-y-3">
        <p className="text-xs text-muted">{formatDate(date, { day: "numeric", month: "short" })} {saveLabel(idea.state)} {idea.state === "error" && idea.message}</p>
        <Field label="Idea" hideLabel rows={2} serif value={idea.value.text} onChange={(text) => idea.update({ text })} onBlur={idea.flush} />
        <div className="flex flex-wrap items-start gap-2">
          {draftId ? (
            <Link href={`/write/${draftId}`} className="btn">Open draft</Link>
          ) : (
            <>
              <ActionButton className="btn" action={async () => { await idea.flush(); await ideaToDraft(id, "note"); }}>Make a note</ActionButton>
              <ActionButton className="btn" action={async () => { await idea.flush(); await ideaToDraft(id, "essay"); }}>Make an essay</ActionButton>
            </>
          )}
          <ActionButton className="btn btn-quiet" confirmText="Delete this idea?"
            action={async () => { localStorage.removeItem(`unsaved:idea:${id}`); await deleteIdea(id); }}>
            Delete
          </ActionButton>
        </div>
      </article>
    </VoiceLang.Provider>
  );
}
