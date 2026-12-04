import { isIngestRequest } from "@/lib/growth/auth"
import { applyIngest, ingestSchema } from "@/lib/growth/schema"
import { getGrowthStore } from "@/lib/growth/store"

// Where the daily automated job pushes tasks and reports.
// Needs "Authorization: Bearer <GROWTH_INGEST_SECRET>" (at least 24 characters, set in the environment).

const MAX_BYTES = 512 * 1024

export async function POST(req: Request) {
  if (!isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getGrowthStore()
  if (!store) return Response.json({ error: "Redis is not configured." }, { status: 503 })

  const raw = await req.text()
  if (raw.length > MAX_BYTES) return Response.json({ error: "Too large." }, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 })
  }
  const parsed = ingestSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: "Invalid data.", issues: parsed.error.issues.slice(0, 10) }, { status: 400 })
  }

  const next = applyIngest(await store.load(), parsed.data)
  await store.save(next)
  return Response.json(
    { ok: true, updatedAt: next.updatedAt, tasks: next.tasks.length, reports: next.reports.length },
    { headers: { "Cache-Control": "no-store" } },
  )
}
