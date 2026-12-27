/** Usage: npm run discover -- https://site.example [more addresses]. Prints the working feed for each. */
import { discoverFeed } from "../src/lib/server/feeds.ts";

const addresses = process.argv.slice(2);
if (!addresses.length) {
  console.log("Give one or more site addresses, for example: npm run discover -- https://aeon.co");
  process.exit(1);
}
await Promise.all(
  addresses.map(async (address) => {
    try {
      const r = await discoverFeed(address);
      console.log(`OK    ${address} -> ${r.feedUrl} (${r.count} entries, ${r.how}, latest ${r.latest.slice(0, 10) || "undated"})`);
    } catch (e) {
      console.log(`FAIL  ${address}: ${e instanceof Error ? e.message : e}`);
    }
  }),
);
