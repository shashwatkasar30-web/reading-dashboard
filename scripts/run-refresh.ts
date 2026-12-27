import { refreshAll } from "../src/lib/server/refresh.ts";

export async function runRefresh() {
  console.log("Fetching feeds...");
  const results = await refreshAll();
  const failed = results.filter((r) => !r.ok);
  for (const r of results.sort((a, b) => a.name.localeCompare(b.name))) {
    console.log(r.ok ? `  ok      ${r.name} (${r.added} new)` : `  FAILED  ${r.name}: ${r.error}`);
  }
  console.log(`\n${results.length - failed.length} feeds worked, ${failed.length} failed. The Sources page shows details.`);
}
