import { isGrowthSession, isIngestRequest } from "@/lib/growth/auth"
import { getGrowthStore } from "@/lib/growth/store"

// Private growth dashboard data. Needs the /growth login cookie (see lib/growth/auth.ts),
// or the daily job's "Authorization: Bearer <GROWTH_INGEST_SECRET>" so it can pick the day's tasks.

export async function GET(req: Request) {
  if (!isGrowthSession(req) && !isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getGrowthStore()
  if (!store) return Response.json({ error: "Redis is not configured." }, { status: 503 })
  return Response.json(await store.load(), { headers: { "Cache-Control": "no-store" } })
}
