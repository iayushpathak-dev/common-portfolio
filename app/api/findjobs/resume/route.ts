import { z } from "zod"

import { isJobSession, isSameOrigin } from "@/lib/jobs/auth"
import { tailorInput } from "@/lib/jobs/resume"
import { getResumeRateLimiter, getResumeStore, MAX_RESUMES, newResumeId, tailorResume } from "@/lib/jobs/resume-service"
import { clientKey } from "@/lib/rate-limit"

// Tailored resumes for the private /findjobs dashboard. Login required.
// GET lists saved resumes. POST { action: "generate", ...input } writes one, { action: "delete", id } removes one.

export const maxDuration = 120

const NO_CACHE = { "Cache-Control": "no-store" }
const unauthorized = () => Response.json({ error: "Unauthorized" }, { status: 401 })
const noStore = () => Response.json({ error: "Redis is not configured." }, { status: 503 })

export async function GET(req: Request) {
  if (!isJobSession(req)) return unauthorized()
  const store = getResumeStore()
  if (!store) return noStore()
  return Response.json({ resumes: await store.list() }, { headers: NO_CACHE })
}

const deleteAction = z.object({ action: z.literal("delete"), id: z.string().regex(/^[a-z0-9]{1,64}$/) })

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: "Forbidden" }, { status: 403 })
  if (!isJobSession(req)) return unauthorized()
  const store = getResumeStore()
  if (!store) return noStore()

  const body = (await req.json().catch(() => null)) as { action?: unknown } | null
  if (body?.action === "delete") {
    const parsed = deleteAction.safeParse(body)
    if (!parsed.success) return Response.json({ error: "Invalid id." }, { status: 400 })
    await store.remove(parsed.data.id)
    return Response.json({ ok: true }, { headers: NO_CACHE })
  }
  if (body?.action !== "generate") return Response.json({ error: "Unknown action." }, { status: 400 })

  const input = tailorInput.safeParse(body)
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message ?? "Invalid request." }, { status: 400 })
  if ((await store.count()) >= MAX_RESUMES) {
    return Response.json({ error: `You have ${MAX_RESUMES} saved resumes. Delete some old ones first.` }, { status: 409 })
  }
  const { success } = await getResumeRateLimiter()
    .limit(`resume:${clientKey(req)}`)
    .catch(() => ({ success: true }))
  if (!success) return Response.json({ error: "That's 20 resumes this hour. Try again later." }, { status: 429 })

  const result = await tailorResume(input.data)
  if (!result.ok) return Response.json({ error: result.error }, { status: 502 })

  const saved = { ...result.value, id: newResumeId(), createdAt: Date.now() }
  await store.save(saved)
  return Response.json({ ok: true, resume: saved }, { headers: NO_CACHE })
}
