/** One passcode protects the whole app. Optional on your own computer, required when hosted. */
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "rd_session";

export const sessionToken = (passcode: string) => createHash("sha256").update(`reading-dashboard:${passcode}`).digest("hex");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function tokenAllowed(token: string | undefined) {
  const passcode = process.env.APP_PASSCODE;
  // Without a passcode the app stays open locally and stays shut on a public host.
  if (!passcode) return !process.env.VERCEL;
  return safeEqual(token ?? "", sessionToken(passcode));
}

export async function requireAuth() {
  if (!tokenAllowed((await cookies()).get(COOKIE)?.value)) throw new Error("Please sign in again.");
}
