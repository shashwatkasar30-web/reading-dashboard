import { asc } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { drafts, ideas, videos } from "@/lib/server/schema";
import { allNotes, getHistory, getSettings, getToday } from "@/lib/server/data";
import { requireAuth } from "@/lib/server/auth";
import { KIND_LABEL, STATUS_LABEL } from "@/lib/types";

export async function GET(request: Request) {
  await requireAuth();
  const format = new URL(request.url).searchParams.get("format") === "json" ? "json" : "md";
  const [notes, draftList, ideaList, videoList, settings, phaseHistory, today] = await Promise.all([
    allNotes(),
    db().select().from(drafts).orderBy(asc(drafts.date)),
    db().select().from(ideas).orderBy(asc(ideas.date)),
    db().select().from(videos),
    getSettings(),
    getHistory(),
    getToday(),
  ]);

  let body: string;
  if (format === "json") {
    body = JSON.stringify({ exported: today, notes, drafts: draftList, ideas: ideaList, videos: videoList, settings, phaseHistory }, null, 2);
  } else {
    const field = (label: string, value: string) => (value.trim() ? `**${label}:** ${value}\n\n` : "");
    body = [
      `# Reading and writing export, ${today}\n`,
      "## Notes\n",
      ...notes.map(
        (n) =>
          `### ${n.title}\n\n[${n.source}](${n.url}) · ${KIND_LABEL[n.kind]} · ${n.date} · ${STATUS_LABEL[n.status]}${n.rating ? ` · ${n.rating}/5` : ""}\n\n` +
          field("Takeaway", n.takeaway) + field("Indian lens", n.indianLens) + field("Question", n.question) + field("Notes", n.notes) + field("Highlights", n.highlights),
      ),
      "## Ideas\n",
      ...ideaList.map((i) => `### ${i.date}\n\n${i.text}\n`),
      "## Drafts\n",
      ...draftList.map(
        (d) => `### ${d.title || "Untitled"} (${d.date}, ${d.format}, ${d.status})\n\n${d.substackUrl ? `Published: ${d.substackUrl}\n\n` : ""}${d.body}\n`,
      ),
      "## Video plans\n",
      ...videoList.map(
        (v) =>
          `### ${draftList.find((d) => d.id === v.draftId)?.title || "Untitled"} (${v.status})\n\n` +
          field("Hook", v.hook) + v.beats.map((b, i) => field(`Beat ${i + 1}`, b.point) + field(`Visual ${i + 1}`, b.visual)).join("") +
          field("Takeaway", v.takeaway) + field("Question to the viewer", v.viewerQuestion) + field("Sources", v.sourcesText),
      ),
    ].join("\n");
  }

  return new Response(body, {
    headers: {
      "content-type": format === "json" ? "application/json; charset=utf-8" : "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="reading-export-${today}.${format}"`,
      "cache-control": "no-store",
    },
  });
}
