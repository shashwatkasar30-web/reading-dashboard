"use client";

import { useEffect, useState } from "react";
import { addSeconds, saveLog, type LogPatch } from "@/app/actions";
import { STATUS_LABEL, type ReadingStatus } from "@/lib/types";
import { saveLabel, useAutosave } from "./autosave";
import { Field } from "./field";
import { Rating } from "./ui";
import { VoiceLang } from "./voice";

type Form = { takeaway: string; notes: string; highlights: string; indianLens: string; question: string };

export function ReadingForm({ itemId, initial, status: savedStatus, rating: savedRating, seconds, voiceLang }: {
  itemId: number; initial: Form; status: ReadingStatus; rating: number; seconds: number; voiceLang: string;
}) {
  const [status, setStatus] = useState(savedStatus);
  const text = useAutosave<Form>(`log:${itemId}`, initial, async (v) => {
    const result = await saveLog(itemId, v);
    // Clearing the takeaway takes a finished piece back to "reading".
    if (!result.ok) setStatus("reading");
    return result;
  });
  const [rating, setRating] = useState(savedRating);
  const [notice, setNotice] = useState("");

  async function mark(patch: LogPatch) {
    setNotice("");
    try {
      await text.flush();
      // Sending the text too means the takeaway just typed counts.
      const result = await saveLog(itemId, { ...text.value, ...patch });
      if (patch.status) {
        setStatus(result.ok ? patch.status : "reading");
        setNotice(result.ok ? (patch.status === "done" ? "Marked done." : "") : (result.message ?? ""));
      }
    } catch {
      setNotice("Not saved. Check your connection and try again.");
    }
  }

  return (
    <VoiceLang.Provider value={voiceLang}>
      <div className="space-y-5">
        <Timer itemId={itemId} savedSeconds={seconds} onStart={() => status === "not_started" && mark({ status: "reading" })} />

        <section className="card space-y-5">
          <Field label="One-line takeaway (needed to mark done)" single maxLength={280} value={text.value.takeaway}
            onChange={(takeaway) => text.update({ takeaway })} onBlur={text.flush} placeholder="The one thing I will remember" />
          <div>
            <span className="label" id="status-label">Status</span>
            <div role="group" aria-labelledby="status-label" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(STATUS_LABEL) as ReadingStatus[]).map((s) => (
                <button key={s} type="button" aria-pressed={status === s} onClick={() => mark({ status: s })}
                  className={`btn ${status === s ? "btn-primary" : ""}`}>
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
            {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
          </div>
          <div>
            <span className="label">Rating</span>
            <Rating label="Rating" value={rating} onChange={(n) => { setRating(n); mark({ rating: n }); }} />
          </div>
        </section>

        <section className="card space-y-5">
          <Field label="Notes" rows={5} serif value={text.value.notes} onChange={(notes) => text.update({ notes })} onBlur={text.flush} />
          <Field label="Highlights (short quotes only)" maxLength={1200} serif value={text.value.highlights}
            onChange={(highlights) => text.update({ highlights })} onBlur={text.flush} hint={`${text.value.highlights.length}/1200`} />
          <Field label="Indian lens" value={text.value.indianLens} onChange={(indianLens) => text.update({ indianLens })} onBlur={text.flush}
            placeholder="An Indian idea, text or thinker this connects to" />
          <Field label="Question it raised" rows={2} value={text.value.question} onChange={(question) => text.update({ question })} onBlur={text.flush} />
          <p role="status" className="h-5 text-xs text-muted">{saveLabel(text.state)} {text.state === "error" && text.message}</p>
        </section>
      </div>
    </VoiceLang.Provider>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Keeps counting while you read in another tab, because it stores the start time. */
function Timer({ itemId, savedSeconds, onStart }: { itemId: number; savedSeconds: number; onStart: () => void }) {
  const key = `timer:${itemId}`;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [manual, setManual] = useState<string | null>(null);

  useEffect(() => {
    const kept = Number(localStorage.getItem(key));
    if (kept) {
      setStartedAt(kept);
      setNow(Date.now());
    }
  }, [key]);
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);

  const running = startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0;

  async function stop() {
    try {
      await addSeconds(itemId, running);
      localStorage.removeItem(key);
      setStartedAt(null);
    } catch {
      alert("The time was not saved. The timer is still running; try again when you are online.");
    }
  }

  return (
    <section className="card flex flex-wrap items-center gap-3">
      <div className="mr-auto">
        <div className="text-sm font-medium">Time spent</div>
        <div className="font-serif text-2xl tabular-nums">{clock(savedSeconds + running)}</div>
      </div>
      {startedAt ? (
        <button type="button" className="btn btn-primary" onClick={stop}>Stop timer</button>
      ) : (
        <button type="button" className="btn" onClick={() => {
          const t = Date.now();
          localStorage.setItem(key, String(t));
          setStartedAt(t);
          setNow(t);
          onStart();
        }}>Start timer</button>
      )}
      <form className="flex items-center gap-2" onSubmit={async (e) => {
        e.preventDefault();
        if (manual === null || manual === "") return;
        await saveLog(itemId, { minutes: Number(manual) });
        setManual(null);
      }}>
        <input type="number" min={0} max={600} inputMode="numeric" aria-label="Total minutes spent" placeholder="min"
          className="input !w-20" value={manual ?? ""} onChange={(e) => setManual(e.target.value)} />
        <button className="btn" disabled={!manual}>Set</button>
      </form>
    </section>
  );
}
