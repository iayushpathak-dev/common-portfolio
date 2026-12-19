import { describe, expect, it } from "vitest"
import type { MLCEngine } from "@mlc-ai/web-llm"

import { buildDhvaniKnowledge } from "@/lib/dhvani/knowledge"
import { streamAnswer } from "@/lib/dhvani/llm"
import { buildIndex, search } from "@/lib/dhvani/retrieve"

const index = buildIndex(buildDhvaniKnowledge().chunks)

/** A stand-in engine that streams the given text a few characters at a time. */
function fakeEngine(text: string) {
  let interrupted = false
  const engine = {
    chat: {
      completions: {
        create: async () =>
          (async function* () {
            for (let i = 0; i < text.length && !interrupted; i += 4)
              yield { choices: [{ delta: { content: text.slice(i, i + 4) } }] }
          })(),
      },
    },
    interruptGenerate: async () => {
      interrupted = true
    },
  }
  return { engine: engine as unknown as MLCEngine, wasInterrupted: () => interrupted }
}

describe("streamAnswer", () => {
  const q = "Where does Ayush work?"
  const result = search(index, q)

  it("hands over each checked sentence as soon as it ends", async () => {
    const { engine } = fakeEngine("Ayush works at FITPASS. He has been there since November 2022.")
    const heard: string[] = []
    const answer = await streamAnswer(engine, q, result, (s) => heard.push(s))
    expect(heard).toEqual(["Ayush works at FITPASS.", "He has been there since November 2022."])
    expect(answer.grounded).toBe(true)
    expect(answer.firstSentenceMs).not.toBeNull()
  })

  it("stops at the first made-up sentence and never speaks it", async () => {
    const { engine, wasInterrupted } = fakeEngine("Ayush works at FITPASS. Before that he was a Staff Engineer at Google. He likes React.")
    const heard: string[] = []
    const answer = await streamAnswer(engine, q, result, (s) => heard.push(s))
    expect(heard).toEqual(["Ayush works at FITPASS."])
    expect(answer.grounded).toBe(false)
    expect(wasInterrupted()).toBe(true)
  })

  it("reports I don't know without speaking", async () => {
    const { engine } = fakeEngine("I don't know.")
    const heard: string[] = []
    const answer = await streamAnswer(engine, q, result, (s) => heard.push(s))
    expect(heard).toEqual([])
    expect(answer.dontKnow).toBe(true)
  })
})
