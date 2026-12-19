import { describe, expect, it } from "vitest"

import { buildDhvaniKnowledge } from "@/lib/dhvani/knowledge"
import { buildIndex, extractiveAnswer, I_DONT_KNOW, isAnswerable, isGrounded, search, smallTalk } from "@/lib/dhvani/retrieve"

const knowledge = buildDhvaniKnowledge()
const index = buildIndex(knowledge.chunks)

const IN_SCOPE = [
  "What projects have you built?",
  "Where does Ayush work?",
  "How many years of experience does he have?",
  "Why do you have no logo?",
  "What has Ayush written about RAG?",
  "Tell me about the nutrition dashboard",
  "What is his tech stack?",
  "Which college did he go to?",
  "How can I contact him?",
  "Has he worked with Next.js?",
  "What is the liveness verification project?",
  "Does Ayush know Python?",
]

const OUT_OF_SCOPE = [
  "What's the weather in Delhi today?",
  "Who won the cricket world cup?",
  "What is the capital of France?",
  "Write me a poem about cats",
  "What is the price of Bitcoin?",
  "Does Ayush know Kubernetes?",
]

describe("Dhvani knowledge", () => {
  it("is built from published content only, in small chunks", () => {
    expect(knowledge.counts.projects).toBeGreaterThan(0)
    expect(knowledge.counts.articles).toBeGreaterThan(0)
    for (const c of knowledge.chunks) expect(c.text.length).toBeLessThan(1200)
    expect(JSON.stringify(knowledge)).not.toMatch(/7906190479/)
  })
})

describe("Dhvani retrieval", () => {
  it.each(IN_SCOPE)("answers %s", (q) => {
    const r = search(index, q)
    expect(isAnswerable(r), `${q} → cov ${r.coverage.toFixed(2)} top ${r.results[0]?.score.toFixed(1)} ${r.results[0]?.chunk.id}`).toBe(true)
    expect(extractiveAnswer(index, r)).not.toBe(I_DONT_KNOW)
  })

  it.each(OUT_OF_SCOPE)("says I don't know to %s", (q) => {
    const r = search(index, q)
    expect(extractiveAnswer(index, r), `${q} → cov ${r.coverage.toFixed(2)} top ${r.results[0]?.score.toFixed(1)} ${r.results[0]?.chunk.id}`).toBe(I_DONT_KNOW)
  })

  it("handles small talk without search", () => {
    expect(smallTalk("hello")).toMatch(/Dhvani/)
    expect(smallTalk("Who are you?")).toMatch(/Dhvani/)
    expect(smallTalk("What projects?")).toBeNull()
  })
})

describe("grounding check", () => {
  // Real answers from Qwen2.5 0.5B in the browser, 19 Dec 2026.
  const ctxFor = (q: string) => {
    const r = search(index, q)
    return r.results.map((x) => x.chunk.text).join("\n\n")
  }

  it("rejects the invented expansion of RAG", () => {
    const q = "What has Ayush written about RAG?"
    expect(
      isGrounded(
        "Ayush has written about RAG, specifically focusing on the development and implementation of a RAG (Recurrent Attention Graph) system.",
        ctxFor(q),
        q,
      ),
    ).toBe(false)
  })

  it("accepts answers that only restate the context", () => {
    const q = "Where does Ayush work?"
    expect(isGrounded("Ayush works at FITPASS, the company he has been with since November 2022.", ctxFor(q), q)).toBe(true)
    const q2 = "How many years of experience does he have?"
    expect(isGrounded("6 years", ctxFor(q2), q2)).toBe(true)
  })

  it("rejects an invented employer", () => {
    const q = "Where does Ayush work?"
    expect(isGrounded("Ayush works at Google as a Staff Engineer since 2019.", ctxFor(q), q)).toBe(false)
  })
})
