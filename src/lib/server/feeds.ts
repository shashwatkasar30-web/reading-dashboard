import Parser from "rss-parser";

// A generic client name: no personal details go to the sites we read from.
const USER_AGENT = "ReadingDashboard/1.0 (personal feed reader)";

export type FeedEntry = {
  url: string; title: string; author: string; publishedAt: string;
  /** The feed's own description */
  summary: string;
  /** The longest text in the feed entry. Used only to count words, never stored. */
  body: string;
};

export async function fetchText(url: string, timeoutMs = 15000): Promise<{ text: string; url: string; type: string }> {
  if (!/^https?:\/\//i.test(url)) throw new Error("The address must start with http or https");
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/html;q=0.8, */*;q=0.5" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`The site answered with error ${res.status}`);
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > 8_000_000) throw new Error("The response is too large to be a feed");
  const type = res.headers.get("content-type") ?? "";
  const charset = /charset=([\w-]+)/i.exec(type)?.[1] ?? /<\?xml[^>]*encoding=["']([\w-]+)/i.exec(new TextDecoder().decode(bytes.slice(0, 200)))?.[1] ?? "utf-8";
  let text: string;
  try {
    text = new TextDecoder(charset).decode(bytes);
  } catch {
    text = new TextDecoder().decode(bytes);
  }
  return { text, url: res.url, type };
}

type Extra = { contentEncoded?: string; dcCreator?: string; description?: string; author?: unknown };
const parser = new Parser<Record<string, never>, Extra>({
  customFields: { item: [["content:encoded", "contentEncoded"], ["dc:creator", "dcCreator"], "description", "author"] },
});

export async function parseFeed(xml: string, baseUrl: string): Promise<FeedEntry[]> {
  // Some feeds contain bare "&" characters that strict XML parsing rejects.
  const clean = xml.replace(/^[\s﻿]+/, "").replace(/&(?!(?:[a-z]+|#\d+|#x[0-9a-f]+);)/gi, "&amp;");
  const feed = await parser.parseString(clean);
  const entries: FeedEntry[] = [];
  for (const item of feed.items ?? []) {
    const link = item.link || (item.guid?.startsWith("http") ? item.guid : "");
    const title = (item.title ?? "").replace(/\s+/g, " ").trim();
    if (!link || !title) continue;
    let url: URL;
    try {
      url = new URL(link, baseUrl);
    } catch {
      continue;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") continue;
    const date = new Date(item.isoDate ?? item.pubDate ?? "");
    const author = [item.dcCreator, item.creator, item.author].find((a): a is string => typeof a === "string") ?? "";
    const bodies = [item.contentEncoded, item.content, item.description, item.summary].filter((x): x is string => typeof x === "string");
    entries.push({
      url: url.toString(),
      title,
      author: author.trim().slice(0, 120),
      publishedAt: Number.isNaN(date.getTime()) ? "" : date.toISOString(),
      summary: [item.description, item.summary, item.contentSnippet, item.content].find((x): x is string => typeof x === "string" && !!x.trim()) ?? "",
      body: bodies.sort((a, b) => b.length - a.length)[0] ?? "",
    });
  }
  return entries;
}

export async function readFeed(url: string): Promise<FeedEntry[]> {
  const res = await fetchText(url);
  return parseFeed(res.text, res.url);
}

/** Feed addresses a web page advertises about itself. */
export function advertisedFeeds(html: string, pageUrl: string): string[] {
  const found: string[] = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!/type=["']?application\/(rss|atom)\+xml/i.test(tag)) continue;
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1] ?? /href=([^\s>]+)/i.exec(tag)?.[1];
    if (!href) continue;
    try {
      found.push(new URL(href.replace(/&amp;/g, "&"), pageUrl).toString());
    } catch {}
  }
  return [...new Set(found)].filter((u) => !/comments?\/feed/i.test(u));
}

const COMMON_PATHS = ["feed", "rss", "feed.xml", "rss.xml", "atom.xml", "feed/", "rss/", "index.xml"];

export type Discovery = { feedUrl: string; count: number; how: "given" | "advertised" | "common path"; latest: string };

/** Find a working feed from a site or feed address. Every returned address has been fetched and parsed. */
export async function discoverFeed(address: string): Promise<Discovery> {
  let firstError = "";
  const attempt = async (url: string, how: Discovery["how"]): Promise<Discovery | null> => {
    try {
      const entries = await readFeed(url);
      if (!entries.length) return null;
      const latest = entries.map((e) => e.publishedAt).sort().at(-1) ?? "";
      return { feedUrl: url, count: entries.length, how, latest };
    } catch (e) {
      firstError ||= e instanceof Error ? e.message : String(e);
      return null;
    }
  };

  let page: { text: string; url: string } | null = null;
  try {
    page = await fetchText(address);
  } catch (e) {
    firstError = e instanceof Error ? e.message : String(e);
  }
  if (page && /^\s*(<\?xml|<rss|<feed|<rdf)/i.test(page.text)) {
    const direct = await attempt(address, "given");
    if (direct) return direct;
  }
  for (const url of page ? advertisedFeeds(page.text, page.url).slice(0, 4) : []) {
    const r = await attempt(url, "advertised");
    if (r) return r;
  }
  const base = new URL(page?.url ?? address);
  const root = base.pathname.endsWith("/") ? base.toString() : base.toString() + "/";
  for (const path of COMMON_PATHS) {
    const r = await attempt(new URL(path, root).toString(), "common path");
    if (r) return r;
  }
  throw new Error(`No working feed found. ${firstError}`.trim());
}
