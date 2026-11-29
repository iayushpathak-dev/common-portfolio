import { describe, expect, it } from "vitest"

import { TECH_NOTES } from "@/content/tech-notes"
import { buildKnowledgeDocuments } from "@/lib/rag/documents"
import { citablePathsForTest } from "./tech-notes-paths"

describe("tech notes", () => {
  it("have unique ids and link to pages that exist", () => {
    const ids = TECH_NOTES.map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const n of TECH_NOTES) expect(citablePathsForTest()).toContain(n.href)
  })

  it("read like plain human writing: no em dashes and no semicolons in prose", () => {
    for (const n of TECH_NOTES) {
      const prose = n.answer.replace(/`[^`]*`/g, "")
      expect(prose, n.id).not.toMatch(/[—–;]/)
    }
  })

  it("are indexed for the assistant and labelled as general notes", () => {
    const docs = buildKnowledgeDocuments().filter((d) => d.id.startsWith("tech-"))
    expect(docs).toHaveLength(TECH_NOTES.length)
    for (const d of docs) expect(d.text).toContain("general technical note")
  })
})
