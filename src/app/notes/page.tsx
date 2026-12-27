import { desc } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { ideas } from "@/lib/server/schema";
import { allNotes, hasNotes } from "@/lib/server/data";
import { NotesBrowser } from "@/components/notes-browser";

export default async function NotesPage() {
  const [notes, ideaList] = await Promise.all([allNotes(), db().select().from(ideas).orderBy(desc(ideas.id))]);
  return (
    <div>
      <h1 className="title">Notes</h1>
      <p className="mt-1 text-muted">Everything you have written down while reading.</p>
      <NotesBrowser notes={notes.filter(hasNotes)} ideas={ideaList.map((i) => ({ id: i.id, text: i.text, date: i.date }))} />
    </div>
  );
}
