import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { drafts } from "@/lib/server/schema";
import { getSettings, notesForDate } from "@/lib/server/data";
import { buildDraft, notesBlock } from "@/lib/drafts";
import { formatDate } from "@/lib/dates";
import { Editor } from "@/components/editor";

export default async function DraftPage({ params }: { params: Promise<{ id: string }> }) {
  const [draft] = await db().select().from(drafts).where(eq(drafts.id, Number((await params).id)));
  if (!draft) notFound();
  const [{ voiceLang }, notes] = await Promise.all([getSettings(), notesForDate(draft.date)]);

  // An untouched draft keeps picking up the notes you add during the day.
  let body = draft.body;
  if (draft.pristine) {
    body = buildDraft(draft.format, notes);
    if (body !== draft.body) await db().update(drafts).set({ body }).where(eq(drafts.id, draft.id));
  }

  return (
    <div>
      <Link href="/write" className="text-sm text-muted underline">← All drafts</Link>
      <h1 className="title mb-4 mt-2">{formatDate(draft.date)}</h1>
      <Editor
        key={`${draft.id}-${draft.format}`}
        voiceLang={voiceLang}
        latestNotes={notesBlock(notes)}
        draft={{ id: draft.id, format: draft.format, title: draft.title, body, status: draft.status, rating: draft.rating, substackUrl: draft.substackUrl }}
      />
      <p className="mt-4 text-sm"><Link href="/guide" className="underline">How to write: seven principles</Link></p>
    </div>
  );
}
