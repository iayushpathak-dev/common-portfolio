import { describe, expect, it } from "vitest"

import { applyIngest, emptyGrowthData, ingestSchema } from "@/lib/growth/schema"

const video = (snapshots: unknown[]) => ({
  id: "ep2-surgeon",
  type: "short",
  title: "ChatGPT Said the Surgeon Dad Is His Mom",
  status: "published",
  steps: [{ category: "test", agentId: "tester", title: "Ran the riddle in 3 apps", status: "done" }],
  snapshots,
})

describe("growth ingest", () => {
  it("merges a video's number snapshots over time instead of replacing them", () => {
    const first = applyIngest(emptyGrowthData(), ingestSchema.parse({ data: { tasks: [video([{ at: "2026-12-05T08:30", label: "1 h", views: 120 }])] } }))
    const second = applyIngest(first, ingestSchema.parse({ data: { tasks: [video([{ at: "2026-12-06T07:30", label: "Day 1", views: 900 }])] } }))
    expect(second.tasks).toHaveLength(1)
    expect(second.tasks[0].snapshots.map((s) => s.views)).toEqual([120, 900])
  })

  it("upserts reports by date, newest first, and removes tasks on request", () => {
    let data = applyIngest(emptyGrowthData(), ingestSchema.parse({ data: { tasks: [video([])], reports: [{ date: "2026-12-04", headline: "a" }] } }))
    data = applyIngest(data, ingestSchema.parse({ data: { reports: [{ date: "2026-12-05", headline: "b" }, { date: "2026-12-04", headline: "a2" }] }, removeTaskIds: ["ep2-surgeon"] }))
    expect(data.reports.map((r) => `${r.date}:${r.headline}`)).toEqual(["2026-12-05:b", "2026-12-04:a2"])
    expect(data.tasks).toHaveLength(0)
  })

  it("rejects a step without a category", () => {
    const bad = { data: { tasks: [{ ...video([]), steps: [{ agentId: "x", title: "t", status: "done" }] }] } }
    expect(ingestSchema.safeParse(bad).success).toBe(false)
  })
})
