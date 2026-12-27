import type { Kind } from "./types.ts";
import { matcher } from "./themes.ts";

const INDIC = matcher(["vedanta", "vedic", "veda", "upanishad", "nyaya", "samkhya", "mimamsa", "vaisheshika", "darshana", "sanskrit", "aryabhata", "brahmagupta", "bhaskara", "panini", "jyotisha", "indic", "bhagavad gita", "mahabharata", "ramayana", "natyashastra", "kerala school", "ayurveda", "shaiva", "vaishnava", "buddhist philosophy", "jainism", "indian knowledge"]);
const SCIENCE = matcher(["physics", "physicist", "mathematics", "mathematician", "theorem", "quantum", "astronomy", "astronomer", "galaxy", "telescope", "particle", "biology", "neuroscience", "spacecraft", "black hole"]);
const INDUSTRY = matcher(["battery", "batteries", "hydrogen", "electric vehicle", "semiconductor", "chipmaker", "startup", "investor", "financing", "market", "industry", "supply chain", "renewable", "solar power", "wind farm", "satellite launch", "space economy", "data center", "factory", "manufacturing"]);

const NOTICE = /\b(?:call for (?:papers|abstracts)|with a discount|discount code|giveaway|webinar|register now|job (?:opening|opportunity)|we(?:'|’)re hiring|book reviews you need|best reviewed|new books out|this week(?:'|’)s (?:links|news)|weekly (?:roundup|digest|links)|newsletter|podcast|winners of the|announcing|is out today|photos? of the (?:day|week)|daily briefing|deals? of the)\b/i;

/** Announcements, link round-ups and adverts are not reading for a daily set. */
export const isNotice = (title: string) => NOTICE.test(title) || title.startsWith("The Download:");

const count = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

/** Source default first, then keyword rules. Fiction sources always stay fiction. */
export function tagKind(sourceKind: Kind, title: string, summary: string): Kind {
  if (sourceKind === "fiction") return "fiction";
  const text = `${title} ${summary}`;
  if (sourceKind === "indic" || count(text, INDIC) >= 1) return "indic";
  // Only the broad essay sources get re-sorted; specialist sources keep their kind.
  if (sourceKind === "essays") {
    const s = count(text, SCIENCE);
    const i = count(text, INDUSTRY);
    if (s >= 2 && s >= i) return "science";
    if (i >= 2) return "industry";
  }
  return sourceKind;
}
