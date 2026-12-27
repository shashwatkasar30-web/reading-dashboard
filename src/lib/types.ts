export const KINDS = ["essays", "indic", "science", "industry", "fiction"] as const;
export type Kind = (typeof KINDS)[number];

export const KIND_LABEL: Record<Kind, string> = {
  essays: "Essays and ideas",
  indic: "Indic lens",
  science: "Science and math",
  industry: "Industry cases",
  fiction: "Short fiction",
};

export type ReadingStatus = "not_started" | "reading" | "done" | "skipped";
export const STATUS_LABEL: Record<ReadingStatus, string> = {
  not_started: "Not started",
  reading: "Reading",
  done: "Done",
  skipped: "Skipped",
};

export type DraftFormat = "note" | "essay";
export type DraftStatus = "idea" | "drafting" | "published";
export const DRAFT_STATUSES: DraftStatus[] = ["idea", "drafting", "published"];
export type VideoStatus = "picked" | "scripted" | "recorded" | "uploaded";
export const VIDEO_STATUSES: VideoStatus[] = ["picked", "scripted", "recorded", "uploaded"];
export type Beat = { point: string; visual: string };

/** Index 0 = Sunday ... 6 = Saturday */
export type Rhythm = Kind[][];

export const DEFAULT_RHYTHM: Rhythm = [
  [],
  ["essays", "indic"],
  ["science", "indic"],
  ["industry"],
  ["essays"],
  ["industry", "essays"],
  ["fiction"],
];

export type Settings = {
  timeZone: string;
  voiceLang: string;
  rhythm: Rhythm;
};

export const DEFAULT_SETTINGS: Settings = {
  timeZone: "Asia/Kolkata",
  voiceLang: "en-IN",
  rhythm: DEFAULT_RHYTHM,
};

export const VOICE_LANGS = [
  ["en-IN", "English (India)"],
  ["hi-IN", "Hindi"],
  ["en-GB", "English (UK)"],
  ["en-US", "English (US)"],
] as const;
