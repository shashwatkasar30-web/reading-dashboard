"use client";

import { deleteVideo, saveVideo } from "@/app/actions";
import { VIDEO_STATUSES, type Beat, type VideoStatus } from "@/lib/types";
import { saveLabel, useAutosave } from "./autosave";
import { Field } from "./field";
import { ActionButton, CopyButton } from "./ui";
import { VoiceLang } from "./voice";

type Video = { id: number; hook: string; beats: Beat[]; takeaway: string; viewerQuestion: string; sourcesText: string; status: VideoStatus };

export function VideoCard({ video, title, voiceLang }: { video: Video; title: string; voiceLang: string }) {
  const script = useAutosave(
    `video:${video.id}`,
    { hook: video.hook, beats: video.beats, takeaway: video.takeaway, viewerQuestion: video.viewerQuestion, sourcesText: video.sourcesText },
    (v) => saveVideo(video.id, v),
  );
  const v = script.value;
  const beat = (i: number, patch: Partial<Beat>) => script.update({ beats: v.beats.map((b, n) => (n === i ? { ...b, ...patch } : b)) });

  const outline = () =>
    [
      `# ${title}`,
      `## Hook (first 30 seconds)\n${v.hook}`,
      ...v.beats.map((b, i) => `## Beat ${i + 1}\n${b.point}\n\nVisual: ${b.visual}`),
      `## Takeaway\n${v.takeaway}`,
      `## Question to the viewer\n${v.viewerQuestion}`,
      `## Sources for the description\n${v.sourcesText}`,
    ].join("\n\n");

  return (
    <VoiceLang.Provider value={voiceLang}>
      <details className="card" open={video.status !== "uploaded"}>
        <summary className="cursor-pointer font-serif text-lg font-semibold">
          {title} <span className="font-sans text-xs font-medium capitalize text-muted">· {video.status}</span>
        </summary>
        <div className="mt-4 space-y-5">
          <div role="group" aria-label="Video status" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {VIDEO_STATUSES.map((s) => (
              <ActionButton key={s} className={`btn w-full capitalize ${video.status === s ? "btn-primary" : ""}`}
                action={async () => { await script.flush(); await saveVideo(video.id, { status: s }); }}>
                {s}
              </ActionButton>
            ))}
          </div>
          <Field label="Hook (first 30 seconds)" serif value={v.hook} onChange={(hook) => script.update({ hook })} onBlur={script.flush} />
          {v.beats.map((b, i) => (
            <fieldset key={i} className="space-y-3 rounded-2xl border border-line p-3">
              <legend className="px-1 text-sm font-semibold">Beat {i + 1}</legend>
              <Field label={`Beat ${i + 1}: the explanation`} serif value={b.point} onChange={(point) => beat(i, { point })} onBlur={script.flush} />
              <Field label={`Beat ${i + 1}: visual or diagram`} rows={2} value={b.visual} onChange={(visual) => beat(i, { visual })} onBlur={script.flush} />
            </fieldset>
          ))}
          <Field label="Takeaway" serif rows={2} value={v.takeaway} onChange={(takeaway) => script.update({ takeaway })} onBlur={script.flush} />
          <Field label="Question to the viewer" rows={2} value={v.viewerQuestion} onChange={(viewerQuestion) => script.update({ viewerQuestion })} onBlur={script.flush} />
          <Field label="Sources for the description" value={v.sourcesText} onChange={(sourcesText) => script.update({ sourcesText })} onBlur={script.flush} />
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton className="btn" text={() => ({ plain: outline() })}>Copy script</CopyButton>
            <ActionButton className="btn btn-quiet" confirmText="Remove this video plan? The post stays." action={() => deleteVideo(video.id)}>Remove</ActionButton>
            <span role="status" className="text-xs text-muted">{saveLabel(script.state)}</span>
          </div>
        </div>
      </details>
    </VoiceLang.Provider>
  );
}
