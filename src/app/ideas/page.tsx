import { desc } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { ideas } from "@/lib/server/schema";
import { getSettings } from "@/lib/server/data";
import { IdeaCard, NewIdea } from "@/components/ideas";

export default async function IdeasPage() {
  const [{ voiceLang }, list] = await Promise.all([getSettings(), db().select().from(ideas).orderBy(desc(ideas.id))]);
  return (
    <div>
      <h1 className="title">Brainstorm</h1>
      <p className="mt-1 text-muted">Type or speak a loose thought. Turn it into a draft when it is ready.</p>
      <div className="mt-4">
        <NewIdea voiceLang={voiceLang} />
      </div>
      <ul className="mt-6 space-y-3">
        {list.map((i) => (
          <li key={i.id}>
            <IdeaCard id={i.id} initial={i.text} date={i.date} draftId={i.draftId} voiceLang={voiceLang} />
          </li>
        ))}
      </ul>
    </div>
  );
}
