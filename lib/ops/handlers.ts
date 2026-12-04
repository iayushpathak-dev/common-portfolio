import "server-only"

import { isIngestRequest, isOpsSession, isSameOrigin } from "@/lib/ops/auth"
import { isJobSession } from "@/lib/jobs/auth"
import { WORKSPACE_INBOX_ID, actionSchema, applyAction, applyFeedbackStatus, applyIngest, checkAgainstConfig, ingestSchema } from "@/lib/ops/schema"
import { getOpsStore } from "@/lib/ops/store"
import { WORKSPACES, type WorkspaceId } from "@/lib/ops/workspaces"

// Shared route logic for the three ops dashboards.
// GET: the dashboard (with its login cookie) or Claude (with the ingest secret) reads everything.
// POST ingest: only Claude, with "Authorization: Bearer <OPS_AGENT_SECRET>".

const NO_CACHE = { "Cache-Control": "no-store" }
const MAX_BYTES = 512 * 1024

export async function readOps(req: Request, id: WorkspaceId, hasSession: (req: Request) => boolean) {
  if (!hasSession(req) && !isIngestRequest(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getOpsStore(id)
  if (!store) return Response.json({ error: "Redis is not configured." }, { status: 503 })
  const [data, inbox] = await Promise.all([store.load(), store.loadInbox()])
  return Response.json({ ...data, inbox }, { headers: NO_CACHE })
}

/** Ayush's yes/no/undo or improvement note from the dashboard. Needs the dashboard login. */
export async function actOps(req: Request, id: WorkspaceId, hasSession: (req: Request) => boolean) {
  if (!isSameOrigin(req)) return Response.json({ error: "Forbidden" }, { status: 403 })
  if (!hasSession(req)) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const store = getOpsStore(id)
  if (!store) return Response.json({ error: "Redis is not configured." }, { status: 503 })
  const parsed = actionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 })
  const data = await store.load()
  if (parsed.data.taskId !== WORKSPACE_INBOX_ID && !data.tasks.some((t) => t.id === parsed.data.taskId))
    return Response.json({ error: "Unknown task." }, { status: 404 })
  const inbox = applyAction(await store.loadInbox(), parsed.data)
  await store.saveInbox(inbox)
  return Response.json({ ok: true, entry: inbox[parsed.data.taskId] }, { headers: NO_CACHE })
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
  if (parsed.data.feedbackStatus.length) await store.saveInbox(applyFeedbackStatus(await store.loadInbox(), parsed.data.feedbackStatus))
  return Response.json(
    {
      ok: true,
      updatedAt: next.updatedAt,
      tasks: next.tasks.length,
      reports: next.reports.length,
    },
    { headers: NO_CACHE },
  )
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
