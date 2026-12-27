import { refreshAll } from "@/lib/server/refresh";
import { safeEqual } from "@/lib/server/auth";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** Called once a day by Vercel Cron, which sends the secret in this header. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(sent, `Bearer ${secret}`)) return new Response("Not allowed", { status: 401 });
  const results = await refreshAll();
  return Response.json({
    added: results.reduce((n, r) => n + r.added, 0),
    failed: results.filter((r) => !r.ok).map((r) => ({ name: r.name, error: r.error })),
  });
}
