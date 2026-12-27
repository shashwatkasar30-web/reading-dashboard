/** Creates the database, adds the starting sources and fetches the feeds. */
import { loadEnv } from "./env.ts";
loadEnv();

const { setupDatabase } = await import("../src/lib/server/setup-db.ts");
const { runRefresh } = await import("./run-refresh.ts");

console.log("Setting up the database...");
await setupDatabase();
await runRefresh();
console.log("\nSetup finished. Start the dashboard with:  npm run dev");
