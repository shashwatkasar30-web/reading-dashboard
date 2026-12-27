import { describe, expect, it } from "vitest";
import { addDays, todayIn, weekStart } from "@/lib/dates";
import { phaseProgress, streak } from "@/lib/progress";
import { pickSet, slotsFor, type Candidate } from "@/lib/picker";
import { buildDraft, draftStats, exportMarkdown } from "@/lib/drafts";
import { readingTime, shortSummary } from "@/lib/reading-time";
import { isNotice, tagKind } from "@/lib/tagging";
import { themesFor } from "@/lib/themes";

const done = (...d: string[]) => new Map(d.map((x) => [x, 1]));
const p1 = [{ date: "2026-01-01", phase: 1 }];
const run = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

describe("dates", () => {
  it("uses the local day, not UTC", () => {
    expect(todayIn("Asia/Kolkata", new Date("2026-11-28T20:00:00Z"))).toBe("2026-11-29");
  });
  it("starts weeks on Monday", () => {
    expect(weekStart("2026-11-29")).toBe("2026-11-23"); // a Sunday
    expect(weekStart("2026-11-23")).toBe("2026-11-23");
  });
});

describe("streak", () => {
  it("skips an unread Sunday and an unfinished today", () => {
    expect(streak(done("2026-11-27", "2026-11-28", "2026-11-30"), p1, "2026-12-01")).toBe(3);
  });
  it("breaks on a missed weekday", () => {
    expect(streak(done("2026-11-24", "2026-11-26"), p1, "2026-11-26")).toBe(1);
  });
});

describe("phase progress", () => {
  const two = done(...run("2026-11-09", 5), ...run("2026-11-16", 5));
  it("offers a move after two weeks of 5 hits", () => {
    expect(phaseProgress(two, p1, "2026-11-23").canMoveUp).toBe(true);
  });
  it("does not offer after one week", () => {
    expect(phaseProgress(done(...run("2026-11-16", 5)), p1, "2026-11-23")).toMatchObject({ canMoveUp: false, goodWeeks: 1 });
  });
  it("starts over after a phase change", () => {
    const h = [...p1, { date: "2026-11-23", phase: 1 }];
    expect(phaseProgress(two, h, "2026-11-23").canMoveUp).toBe(false);
  });
  it("needs two pieces a day in phase 2", () => {
    expect(phaseProgress(two, [{ date: "2026-01-01", phase: 2 }], "2026-11-23").goodWeeks).toBe(0);
  });
});

const c = (id: number, kind: Candidate["kind"], tags: string[]): Candidate => ({ id, kind, sourceId: id, publishedAt: "2026-11-20", fetchedAt: "2026-11-20", tags });

describe("picker", () => {
  it("prefers a thread shared across kinds", () => {
    const pool = [c(1, "essays", ["Time"]), c(2, "indic", ["Time"]), c(3, "essays", ["Money"]), c(4, "indic", ["Art"])];
    const r = pickSet(["essays", "indic"], pool, "2026-11-29");
    expect(r.thread).toBe("Time");
    expect(r.itemIds).toEqual([1, 2]);
  });
  it("fills an empty kind from others and never repeats", () => {
    const r = pickSet(["indic", "indic"], [c(1, "essays", []), c(2, "science", [])], "2026-11-29");
    expect(new Set(r.itemIds).size).toBe(2);
  });
  it("extends the rhythm up to the phase size", () => {
    expect(slotsFor(["industry"], 4)).toEqual(["industry", "essays", "indic", "science"]);
    expect(slotsFor(["essays", "indic"], 1)).toEqual(["essays"]);
  });
});

describe("drafts", () => {
  const src = [{ title: "On time", url: "https://example.com/a", source: "Aeon", takeaway: "secret takeaway", notes: "", highlights: "", indianLens: "kala", question: "" }];
  it("exports without prompts or private notes but keeps sources", () => {
    const body = "My opening line.\n" + buildDraft("essay", src);
    const md = exportMarkdown("Title", body);
    expect(md).toContain("# Title");
    expect(md).toContain("My opening line.");
    expect(md).toContain("- [On time](https://example.com/a)");
    expect(md).not.toContain("Hook:");
    expect(md).not.toContain("secret takeaway");
  });
  it("keeps the writer's own links and bracketed lines", () => {
    expect(exportMarkdown("", "[a](https://x.y)\n[sic]")).toBe("[a](https://x.y)\n[sic]\n");
  });
  it("drops an empty Sources heading", () => {
    expect(exportMarkdown("", "Text\n\n## Sources\n")).toBe("Text\n");
  });
  it("counts only the writing", () => {
    expect(draftStats(buildDraft("note", src)).words).toBe(0);
    expect(draftStats("one two three").words).toBe(3);
  });
});

describe("feed text", () => {
  it("estimates from full text, else falls back", () => {
    expect(readingTime("<p>" + "word ".repeat(2300) + "</p>", 7)).toEqual({ minutes: 10, approx: false });
    expect(readingTime("short teaser", 7)).toEqual({ minutes: 7, approx: true });
  });
  it("keeps summaries short", () => {
    expect(shortSummary("<b>" + "abc ".repeat(500) + "</b>").length).toBeLessThanOrEqual(301);
  });
  it("does not read everyday phrases as a theme", () => {
    expect(themesFor("The best time to eat dinner", "It is time to talk about food.")).not.toContain("Time");
    expect(themesFor("What is time?", "")).toContain("Time");
  });
  it("spots announcements and round-ups", () => {
    expect(isNotice("After Anger is out today – with a discount!")).toBe(true);
    expect(isNotice("5 Book Reviews You Need to Read This Week")).toBe(true);
    expect(isNotice("How Aryabhata measured the sky")).toBe(false);
    expect(isNotice("The Download: AI and permafrost")).toBe(true);
  });
  it("tags by keyword and source", () => {
    expect(tagKind("essays", "What Nyaya logic knew", "")).toBe("indic");
    expect(tagKind("essays", "A theorem that surprised a physicist", "")).toBe("science");
    expect(tagKind("fiction", "Sanskrit nights", "")).toBe("fiction");
    expect(themesFor("The cost of green hydrogen", "")).toContain("Energy and climate");
  });
});
