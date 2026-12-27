/** Threads that connect pieces across kinds. Keywords match whole words, with an optional plural "s". */
export const THEMES: Record<string, string[]> = {
  "Time": ["time", "calendar", "clock", "history", "ancient", "future", "memory", "eternity", "kala", "yuga", "past"],
  "Space and the cosmos": ["space", "cosmos", "cosmic", "universe", "astronomy", "astronomer", "star", "planet", "moon", "solar system", "satellite", "orbit", "rocket", "galaxy", "telescope", "isro", "nasa", "eclipse", "jyotisha", "black hole"],
  "Number and form": ["mathematics", "math", "maths", "mathematician", "number", "geometry", "algebra", "theorem", "proof", "infinity", "zero", "pattern", "symmetry", "ganita", "equation", "prime"],
  "Energy and climate": ["energy", "climate", "carbon", "emission", "solar", "wind", "battery", "batteries", "hydrogen", "grid", "electricity", "oil", "coal", "heat", "renewable", "nuclear"],
  "Mind and consciousness": ["mind", "consciousness", "brain", "attention", "psychology", "self", "dream", "emotion", "meditation", "yoga", "vedanta", "perception"],
  "Machines and intelligence": ["ai", "artificial intelligence", "machine", "algorithm", "robot", "computer", "software", "chip", "data", "internet", "technology"],
  "Money and markets": ["finance", "financing", "market", "economy", "economic", "money", "investment", "investor", "bank", "trade", "funding", "startup", "price", "cost", "industry"],
  "Language and story": ["language", "story", "stories", "poem", "poetry", "literature", "book", "writing", "writer", "translation", "sanskrit", "grammar", "myth", "epic", "novel"],
  "Life and nature": ["life", "nature", "animal", "plant", "forest", "ocean", "water", "species", "evolution", "biology", "ecology", "river", "body", "health"],
  "Beauty and art": ["art", "artist", "beauty", "aesthetic", "music", "painting", "dance", "architecture", "temple", "design", "rasa", "sculpture", "film"],
  "Knowledge and belief": ["philosophy", "philosopher", "knowledge", "truth", "logic", "reason", "religion", "god", "ethics", "nyaya", "darshana", "upanishad", "science", "education", "learning"],
};

export function matcher(words: string[]): RegExp {
  const body = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return new RegExp(`\\b(?:${body})s?\\b`, "gi");
}

const themeMatchers = Object.entries(THEMES).map(([name, words]) => [name, matcher(words)] as const);

/** Everyday phrases that use a theme word without being about it. */
const IDIOMS = /\b(?:(?:best|first|this|that|next|last|any|every|one|right|same|long|real|full|part|high)[ -]time|time (?:to|for)|in the past|past (?:week|month|year|decade)s?)\b/gi;

/** Up to three themes, strongest first. The title counts twice. */
export function themesFor(title: string, summary: string): string[] {
  const text = `${title} ${title} ${summary}`.replace(IDIOMS, " ");
  return themeMatchers
    .map(([name, re]) => [name, text.match(re)?.length ?? 0] as const)
    // A single passing mention in a summary is not enough to carry a thread.
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);
}
