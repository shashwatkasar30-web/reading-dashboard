import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, tokenAllowed } from "@/lib/server/auth";

export function proxy(request: NextRequest) {
  if (tokenAllowed(request.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (request.nextUrl.pathname === "/login") return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // The cron route checks its own secret. App icons and the manifest must load without signing in.
  matcher: ["/((?!_next/|api/cron/|manifest.webmanifest|sw.js|offline.html|icons/|favicon.ico).*)"],
};
