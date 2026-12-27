import { desc } from "drizzle-orm";
import { db } from "@/lib/server/db";
import { cases } from "@/lib/server/schema";
import { itemsByIds } from "@/lib/server/data";
import { CaseCard } from "@/components/case-card";

export default async function CasesPage() {
  const list = await db().select().from(cases).orderBy(desc(cases.date)).limit(40);
  const cards = await Promise.all(list.map(async (card) => ({ card, readings: await itemsByIds(card.itemIds) })));
  return (
    <div>
      <h1 className="title">Cases</h1>
      <p className="mt-1 text-muted">Up to two a week, on days with an industry case in your rhythm.</p>
      {!cards.length && <p className="card mt-5">No cases yet. The next one appears on an industry day once there are enough related pieces.</p>}
      <div className="mt-5 space-y-4">
        {cards.map(({ card, readings }) => <CaseCard key={card.id} card={card} readings={readings} />)}
      </div>
    </div>
  );
}
