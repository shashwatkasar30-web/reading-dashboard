/** Fetches new pieces from every feed. Run once a day. */
import { loadEnv } from "./env.ts";
loadEnv();

const { runRefresh } = await import("./run-refresh.ts");
await runRefresh();
