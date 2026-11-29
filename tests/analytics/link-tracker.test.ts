import { describe, expect, it } from "vitest"

import { linkEvent } from "@/components/analytics/link-tracker"

describe("linkEvent", () => {
  it("tracks contact links by method", () => {
    expect(linkEvent("mailto:me@example.com")).toEqual({ name: "contact_click", params: { method: "email" } })
    expect(linkEvent("https://wa.me/911234567890")?.params.method).toBe("whatsapp")
    expect(linkEvent("https://www.linkedin.com/in/someone")?.params.method).toBe("linkedin")
    expect(linkEvent("https://github.com/someone")?.params.method).toBe("github")
  })

  it("tracks the resume PDF as a download", () => {
    expect(linkEvent("/resume.pdf")).toEqual({ name: "file_download", params: { file_name: "resume.pdf", file_extension: "pdf" } })
  })

  it("ignores ordinary links", () => {
    expect(linkEvent("/projects")).toBeNull()
    expect(linkEvent("https://nextjs.org/docs")).toBeNull()
  })
})
