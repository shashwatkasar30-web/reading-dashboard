/** Copies everything in the local database into an empty Turso database. See DEPLOY.md. */
import { createClient } from "@libsql/client";
import { loadEnv } from "./env.ts";
loadEnv();

const url = process.env.TURSO_DATABASE_URL;
if (!url || url.startsWith("file:")) {
  console.log("Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to your .env file first.");
  process.exit(1);
}
const { setupDatabase } = await import("../src/lib/server/setup-db.ts");
const local = createClient({ url: "file:./data/reading.db" });
const cloud = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

// Parents come before the rows that point at them.
const TABLES = ["sources", "items", "daily_sets", "set_slots", "reading_log", "drafts", "ideas", "cases", "videos", "settings", "phase_history"];

await setupDatabase();
const used = await cloud.execute("select (select count(*) from reading_log) + (select count(*) from drafts) + (select count(*) from ideas) as n");
if (Number(used.rows[0].n) > 0) {
  console.log("The online database already has notes in it, so nothing was changed.");
  process.exit(1);
}

// One transaction: it all arrives, or the online database stays as it was.
const statements = [...TABLES].reverse().map((t) => ({ sql: `delete from ${t}`, args: [] as never[] }));
for (const table of TABLES) {
  const { columns, rows } = await local.execute(`select * from ${table}`);
  const sql = `insert into ${table} (${columns.join(",")}) values (${columns.map(() => "?").join(",")})`;
  for (const row of rows) statements.push({ sql, args: columns.map((_, i) => row[i]) as never[] });
  console.log(`  ${table}: ${rows.length}`);
}
await cloud.batch(statements, "write");
console.log("\nDone. Your notes are now in the online database.");
