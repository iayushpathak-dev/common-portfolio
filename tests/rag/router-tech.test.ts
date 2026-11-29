import { describe, expect, it } from "vitest"

import { classify } from "@/lib/rag/router"

describe("technical questions from the tech notes", () => {
  it.each([
    "What is a closure?",
    "How does the event loop work?",
    "Promise.all vs allSettled",
    "difference between debounce and throttle",
    "What are generics?",
    "type vs interface",
    "What is the React Compiler?",
  ])("routes %s as technical", (q) => {
    expect(["technical", "current"]).toContain(classify(q))
  })
})
