import type { Kind } from "../types.ts";

export type SeedSource = {
  name: string; siteUrl: string; feedUrl: string; kind: Kind;
  /** Used when the feed gives too little text to measure reading time */
  minutes: number; muted?: boolean; error?: string;
};

/**
 * Every feed address here was fetched and parsed successfully on 2026-11-29 or 2026-11-30.
 * Sources with an empty address could not be verified and show as failed on the Sources page.
 */
export const SEED_SOURCES: SeedSource[] = [
  { name: "Aeon", siteUrl: "https://aeon.co", feedUrl: "https://aeon.co/feed.rss", kind: "essays", minutes: 15 },
  { name: "Psyche", siteUrl: "https://psyche.co", feedUrl: "https://psyche.co/feed.rss", kind: "essays", minutes: 8 },
  { name: "Noema", siteUrl: "https://www.noemamag.com", feedUrl: "https://www.noemamag.com/feed/", kind: "essays", minutes: 14 },
  { name: "JSTOR Daily", siteUrl: "https://daily.jstor.org", feedUrl: "https://daily.jstor.org/feed", kind: "essays", minutes: 8 },
  { name: "The Marginalian", siteUrl: "https://www.themarginalian.org", feedUrl: "https://feeds.feedburner.com/brainpickings/rss", kind: "essays", minutes: 8 },
  { name: "Works in Progress", siteUrl: "https://worksinprogress.co", feedUrl: "https://worksinprogress.co/rss.xml", kind: "essays", minutes: 18 },
  { name: "Literary Hub", siteUrl: "https://lithub.com", feedUrl: "https://lithub.com/feed/", kind: "essays", minutes: 8 },

  { name: "Stanford Encyclopedia of Philosophy", siteUrl: "https://plato.stanford.edu", feedUrl: "https://plato.stanford.edu/rss/sep.xml", kind: "essays", minutes: 45 },
  { name: "Internet Encyclopedia of Philosophy", siteUrl: "https://iep.utm.edu", feedUrl: "https://iep.utm.edu/feed/", kind: "essays", minutes: 30 },
  { name: "1000-Word Philosophy", siteUrl: "https://1000wordphilosophy.com", feedUrl: "https://1000wordphilosophy.com/feed/", kind: "essays", minutes: 5 },
  { name: "Philosophy Now", siteUrl: "https://www.philosophynow.org", feedUrl: "https://philosophynow.org/rss", kind: "essays", minutes: 10 },
  { name: "The Public Domain Review", siteUrl: "https://publicdomainreview.org", feedUrl: "https://publicdomainreview.org/rss.xml", kind: "essays", minutes: 12 },
  { name: "The MIT Press Reader", siteUrl: "https://thereader.mitpress.mit.edu", feedUrl: "https://thereader.mitpress.mit.edu/feed/", kind: "essays", minutes: 10 },

  { name: "Indica Today", siteUrl: "https://www.indica.today", feedUrl: "https://www.indica.today/feed/", kind: "indic", minutes: 10 },
  { name: "Sahapedia", siteUrl: "https://www.sahapedia.org", feedUrl: "https://www.sahapedia.org/rss.xml", kind: "indic", minutes: 12 },
  { name: "The Indian Philosophy Blog", siteUrl: "https://indianphilosophyblog.org", feedUrl: "https://indianphilosophyblog.org/feed/", kind: "indic", minutes: 8 },

  { name: "Quanta Magazine", siteUrl: "https://www.quantamagazine.org", feedUrl: "https://www.quantamagazine.org/feed/", kind: "science", minutes: 12 },
  { name: "Nautilus", siteUrl: "https://nautil.us", feedUrl: "https://nautil.us/feed", kind: "science", minutes: 10 },
  { name: "Plus Magazine", siteUrl: "https://plus.maths.org", feedUrl: "https://plus.maths.org/rss.xml", kind: "science", minutes: 8 },
  { name: "Scientific American", siteUrl: "https://www.scientificamerican.com", feedUrl: "https://www.scientificamerican.com/platform/syndication/rss/", kind: "science", minutes: 7 },
  { name: "NASA", siteUrl: "https://www.nasa.gov", feedUrl: "https://www.nasa.gov/feed/", kind: "science", minutes: 4 },
  { name: "Knowable Magazine", siteUrl: "https://knowablemagazine.org", feedUrl: "https://knowablemagazine.org/rss", kind: "science", minutes: 10 },
  { name: "ISRO", siteUrl: "https://www.isro.gov.in", feedUrl: "", kind: "science", minutes: 4, error: "No feed found on isro.gov.in (the site answered with error 404)." },

  { name: "MIT Technology Review", siteUrl: "https://www.technologyreview.com", feedUrl: "https://www.technologyreview.com/feed", kind: "industry", minutes: 8 },
  { name: "IEEE Spectrum", siteUrl: "https://spectrum.ieee.org", feedUrl: "https://spectrum.ieee.org/feeds/feed.rss", kind: "industry", minutes: 7 },
  { name: "Rest of World", siteUrl: "https://restofworld.org", feedUrl: "https://restofworld.org/feed/latest", kind: "industry", minutes: 10 },
  { name: "Carbon Brief", siteUrl: "https://www.carbonbrief.org", feedUrl: "https://www.carbonbrief.org/feed", kind: "industry", minutes: 12 },
  { name: "Canary Media", siteUrl: "https://www.canarymedia.com", feedUrl: "https://www.canarymedia.com/rss.rss", kind: "industry", minutes: 6 },
  { name: "Our World in Data", siteUrl: "https://ourworldindata.org", feedUrl: "https://ourworldindata.org/atom.xml", kind: "industry", minutes: 8 },

  { name: "SpaceNews", siteUrl: "https://spacenews.com", feedUrl: "https://spacenews.com/feed/", kind: "industry", minutes: 6 },
  { name: "Mongabay India", siteUrl: "https://india.mongabay.com", feedUrl: "https://india.mongabay.com/feed", kind: "science", minutes: 8 },

  { name: "Literary Hub Fiction", siteUrl: "https://lithub.com/category/fictionandpoetry/", feedUrl: "https://lithub.com/category/fictionandpoetry/feed/", kind: "fiction", minutes: 15 },
  { name: "Electric Literature: Recommended Reading", siteUrl: "https://electricliterature.com/category/recommended-reading/", feedUrl: "https://electricliterature.com/category/recommended-reading/feed/", kind: "fiction", minutes: 20 },
  { name: "Standard Ebooks", siteUrl: "https://standardebooks.org", feedUrl: "https://standardebooks.org/feeds/atom/new-releases", kind: "fiction", minutes: 240, muted: true },
  { name: "Project Gutenberg", siteUrl: "https://www.gutenberg.org", feedUrl: "", kind: "fiction", minutes: 20, error: "The feed could not be reached (the site answered with error 503)." },
];

export const STORY_SOURCE = "Public-domain stories";

const WIKI = "https://en.wikisource.org/wiki/";
const story = (title: string, author: string, page: string, words: number) => ({
  title,
  author,
  url: WIKI + encodeURI(page.replace(/ /g, "_")),
  // Word counts reported by Wikisource's search on 2026-11-29
  minutes: Math.max(1, Math.round(words / 230)),
});

export const STORIES = [
  story("The Gift of the Magi", "O. Henry", "The Four Million/The Gift of the Magi", 2118),
  story("The Last Leaf", "O. Henry", "The Trimmed Lamp (1907)/The Last Leaf", 2408),
  story("The Necklace", "Guy de Maupassant", "Stories by Foreign Authors (French I)/The Necklace", 2973),
  story("The Tell-Tale Heart", "Edgar Allan Poe", "Mystery Tales of Edgar Allan Poe/The Tell-Tale Heart", 2165),
  story("The Bet", "Anton Chekhov", "The Bet and Other Stories/The Bet", 2745),
  story("The Lady with the Dog", "Anton Chekhov", "The Tales of Chekhov/Volume 3/The Lady with the Dog", 6747),
  story("The Machine Stops, Chapter I", "E. M. Forster", "The Machine Stops/Chapter I", 4490),
  story("The Star", "H. G. Wells", "Tales of Space and Time/The Star", 4528),
  story("The Yellow Wall Paper", "Charlotte Perkins Gilman", "The Yellow Wall Paper", 6357),
  story("The Open Window", "Saki", "Beasts and Super-Beasts/The Open Window", 1236),
];
