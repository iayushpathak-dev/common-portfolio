import { describe, expect, it } from "vitest"

import { actionSchema, applyAction, applyFeedbackStatus, applyIngest, checkAgainstConfig, emptyOpsData, ingestSchema } from "@/lib/ops/schema"
import { WORKSPACES } from "@/lib/ops/workspaces"

const video = (snapshots: unknown[], stage = "published") => ({
  id: "ep2-surgeon",
  kind: "short",
  stage,
  title: "ChatGPT Said the Surgeon Dad Is His Mom",
  steps: [{ category: "test", agentId: "lab", title: "Ran the riddle in 3 apps", status: "done" }],
  snapshots,
})

describe("ops ingest", () => {
  it("merges a task's number snapshots over time instead of replacing them", () => {
    const first = applyIngest(emptyOpsData(), ingestSchema.parse({ data: { tasks: [video([{ at: "2026-12-05T08:30", label: "1 h", values: { views: 120 } }])] } }))
    const second = applyIngest(first, ingestSchema.parse({ data: { tasks: [video([{ at: "2026-12-06T07:30", label: "Day 1", values: { views: 900 } }])] } }))
    expect(second.tasks).toHaveLength(1)
    expect(second.tasks[0].snapshots.map((s) => s.values.views)).toEqual([120, 900])
  })

  it("upserts reports by date, newest first, and removes tasks on request", () => {
    let data = applyIngest(emptyOpsData(), ingestSchema.parse({ data: { tasks: [video([])], reports: [{ date: "2026-12-04", headline: "a" }] } }))
    data = applyIngest(data, ingestSchema.parse({ data: { reports: [{ date: "2026-12-05", headline: "b" }, { date: "2026-12-04", headline: "a2" }] }, removeTaskIds: ["ep2-surgeon"] }))
    expect(data.reports.map((r) => `${r.date}:${r.headline}`)).toEqual(["2026-12-05:b", "2026-12-04:a2"])
    expect(data.tasks).toHaveLength(0)
  })

  it("refuses stages, kinds, categories and metrics the dashboard doesn't have", () => {
    const ok = ingestSchema.parse({ data: { tasks: [video([{ at: "x", values: { views: 1 } }])] } })
    expect(checkAgainstConfig(ok.data, WORKSPACES.growth)).toEqual([])
    const bad = ingestSchema.parse({ data: { tasks: [video([{ at: "x", values: { vews: 1 } }], "live")] } })
    const errors = checkAgainstConfig(bad.data, WORKSPACES.growth)
    expect(errors.some((e) => e.includes('stage "live"'))).toBe(true)
    expect(errors.some((e) => e.includes('metric "vews"'))).toBe(true)
    expect(checkAgainstConfig(ok.data, WORKSPACES.jobs).length).toBeGreaterThan(0)
  })

  it("every workspace has exactly one 'needs your yes' stage", () => {
    for (const w of Object.values(WORKSPACES)) expect(w.stages.filter((s) => s.tone === "waiting")).toHaveLength(1)
  })
})

describe("pipeline run state", () => {
  it("keeps the run when an ingest doesn't mention it, and stamps it when it does", () => {
    const started = applyIngest(emptyOpsData(), ingestSchema.parse({ data: { run: { state: "running", flowIndex: 0, activity: "Testing Ep 2" } } }), new Date("2026-12-04T12:00:00Z"))
    expect(started.run).toMatchObject({ state: "running", flowIndex: 0, updatedAt: "2026-12-04T12:00:00.000Z" })
    const later = applyIngest(started, ingestSchema.parse({ data: { reports: [{ date: "2026-12-04" }] } }))
    expect(later.run.state).toBe("running")
  })

  it("refuses a flow position past the pipeline", () => {
    const bad = ingestSchema.parse({ data: { run: { state: "running", flowIndex: 9 } } })
    expect(checkAgainstConfig(bad.data, WORKSPACES.growth)[0]).toContain("flowIndex")
  })
})

describe("merge keeps what is not sent", () => {
  it("does not wipe targets or agents when an ingest only sends a report", () => {
    const first = applyIngest(emptyOpsData(), ingestSchema.parse({ data: { targets: [{ label: "Views", target: "5,000" }], agents: [{ id: "lab", name: "Lab" }] } }))
    const later = applyIngest(first, ingestSchema.parse({ data: { reports: [{ date: "2026-12-05" }] } }))
    expect(later.targets).toHaveLength(1)
    expect(later.agents).toHaveLength(1)
  })
})

describe("dashboard yes/no and notes", () => {
  it("records a decision, undoes it, and keeps notes with their status", () => {
    const now = new Date("2026-12-04T13:00:00Z")
    let inbox = applyAction({}, { action: "yes", taskId: "ep2" }, now)
    expect(inbox.ep2.decision?.state).toBe("yes")
    inbox = applyAction(inbox, { action: "undo", taskId: "ep2" }, now)
    expect(inbox.ep2.decision).toBeUndefined()
    inbox = applyAction(inbox, { action: "feedback", taskId: "ep2", text: "Funnier hook" }, now, () => "n1")
    inbox = applyFeedbackStatus(inbox, [{ taskId: "ep2", feedbackId: "n1", status: "done" }])
    expect(inbox.ep2.feedback).toEqual([{ id: "n1", at: now.toISOString(), text: "Funnier hook", status: "done", kind: "edit" }])
    inbox = applyAction(inbox, { action: "research", taskId: "_dashboard", text: "Why did the Breakup Test get more comments?" }, now, () => "r1")
    expect(inbox._dashboard.feedback[0]).toMatchObject({ id: "r1", kind: "research", status: "new" })
  })

  it("refuses an empty note and an unknown action", () => {
    expect(actionSchema.safeParse({ action: "feedback", taskId: "ep2", text: "" }).success).toBe(false)
    expect(actionSchema.safeParse({ action: "publish", taskId: "ep2" }).success).toBe(false)
  })
})
