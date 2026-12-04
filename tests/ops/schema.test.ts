import { describe, expect, it } from "vitest"

import { applyIngest, checkAgainstConfig, emptyOpsData, ingestSchema } from "@/lib/ops/schema"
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
