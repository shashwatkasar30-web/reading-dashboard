/** All app dates are "YYYY-MM-DD" strings in the user's time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const toUtc = (d: string) => new Date(d + "T00:00:00Z");

export function addDays(d: string, n: number): string {
  const x = toUtc(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}

/** 0 = Sunday */
export function weekday(d: string): number {
  return toUtc(d).getUTCDay();
}

/** Monday of the Monday-to-Sunday week containing d */
export function weekStart(d: string): string {
  return addDays(d, -((weekday(d) + 6) % 7));
}

export function formatDate(d: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }): string {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(toUtc(d));
}
