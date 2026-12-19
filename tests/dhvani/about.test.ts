import { describe, expect, it } from "vitest"

import { PRIVATE_ANSWER } from "@/content/about-ayush"
import { buildDhvaniKnowledge } from "@/lib/dhvani/knowledge"
import { buildIndex, directAnswer, extractiveAnswer, search, smallTalk, toThirdPerson } from "@/lib/dhvani/retrieve"

const index = buildIndex(buildDhvaniKnowledge().chunks)
const answer = (q: string) => {
  const r = search(index, q)
  return smallTalk(q) ?? directAnswer(index, q, r) ?? extractiveAnswer(index, r)
}

// Questions found answering wrong on 19 Dec 2026 (before the about-Ayush set), with what a right answer must contain.
const CASES: [string, string][] = [
  ["Who is Ayush?", "Senior Frontend Engineer"],
  ["Tell me about Ayush", "Senior Frontend Engineer"],
  ["Where does he live?", "Delhi NCR"],
  ["What is his full name?", "Ayush Pathak"],
  ["Where does he work?", "FITPASS"],
  ["What is his job title?", "Senior Frontend Engineer"],
  ["Which college did he go to?", "Graphic Era"],
  ["Is he looking for a job?", "open to full-time"],
  ["Why should I hire him?", "frontend architecture"],
  ["Who made you?", "Ayush built me"],
  ["What does Dhvani mean?", "sound"],
  ["Does he know React?", "Yes"],
  ["Does he know Redux?", "Yes"],
  ["Does Ayush know Kubernetes?", "I don't see Kubernetes"],
  ["Does he know Python?", "basics of Python"],
  ["What is his phone number?", "WhatsApp"],
  ["What is QTickets?", "ticket booking"],
]

describe("about Ayush", () => {
  it.each(CASES)("%s", (q, expected) => {
    expect(answer(q)).toContain(expected)
  })

  it.each(["How old is he?", "What is his salary?", "Is he married?"])("keeps %s private", (q) => {
    expect(answer(q)).toBe(PRIVATE_ANSWER)
  })

  // Ayush's own answers, 19 Dec 2026.
  it.each([
    ["Where is he from?", "Pithoragarh"],
    ["What are his hobbies?", "plants"],
    ["What does he do in his free time?", "pets"],
    ["Which languages does he speak?", "Hindi and English"],
    ["Does he have a YouTube channel?", "AI Made Usable"],
    ["What is his notice period?", "45 days"],
    ["Can he relocate?", "relocation"],
    ["What kind of role is he looking for?", "Product Engineer"],
    ["Where did he go to school?", "HNIC"],
  ])("knows %s", (q, expected) => {
    expect(answer(q)).toContain(expected)
  })

  it("never answers a personal question with an article sentence", () => {
    expect(answer("What are his goals?")).not.toMatch(/ABHA/)
  })

  it("talks about Ayush in the third person", () => {
    expect(toThirdPerson("I've been at FITPASS since 2022. I mentor two developers and my team ships.")).toBe(
      "Ayush has been at FITPASS since 2022. He mentors two developers and his team ships.",
    )
    expect(toThirdPerson("I know the basics. I built it myself.")).toBe("Ayush knows the basics. He built it himself.")
  })
})
