import "server-only"

import { isIngestRequest, isOpsSession } from "@/lib/ops/auth"
import { isJobSession } from "@/lib/jobs/auth"
import { applyIngest, checkAgainstConfig, ingestSchema } from "@/lib/ops/schema"
import { getOpsStore } from "@/lib/ops/store"
import { WORKSPACES, type WorkspaceId } from "@/lib/ops/workspaces"

// Shared route logic for the three ops dashboards.
// GET: the dashboard (with its login cookie) or Claude (with the ingest secret) reads everything.
// POST ingest: only Claude, with "Authorization: Bearer <OPS_INGEST_SECRET>".

const NO_CACHE = { "Cache-Control": "no-store" }
const MAX_BYTES = 512 * 1024

export async function readOps(req: Request, id: WorkspaceId, hasSession: (req: Request) => boolean) {
  if (!hasSession(req) && !isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getOpsStore(id)
  if (!store) return Response.json({ error: "Redis is not configured." }, { status: 503 })
  return Response.json(await store.load(), { headers: NO_CACHE })
}

export async function ingestOps(req: Request, id: WorkspaceId) {
  if (!isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getOpsStore(id)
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
  if (!parsed.success) return Response.json({ error: "Invalid data.", issues: parsed.error.issues.slice(0, 10) }, { status: 400 })
  const unknownIds = checkAgainstConfig(parsed.data.data, WORKSPACES[id])
  if (unknownIds.length) return Response.json({ error: "Unknown ids for this dashboard.", issues: unknownIds }, { status: 400 })

  const next = applyIngest(await store.load(), parsed.data)
  await store.save(next)
  return Response.json({ ok: true, updatedAt: next.updatedAt, tasks: next.tasks.length, reports: next.reports.length }, { headers: NO_CACHE })
}

/** Whether each of the three pipelines is running now. Readable with either dashboard login. */
export async function readStatus(req: Request) {
  if (!isOpsSession(req) && !isJobSession(req) && !isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const ids = Object.keys(WORKSPACES) as WorkspaceId[]
  const runs = await Promise.all(
    ids.map(async (id) => {
      const store = getOpsStore(id)
      const data = store ? await store.load() : null
      return { id, run: data?.run ?? { state: "idle", activity: "" } }
    }),
  )
  return Response.json({ runs }, { headers: NO_CACHE })
}
