import { describe, expect, it } from "vitest"

import { findWake, isGoodbye, isQuestion } from "@/lib/dhvani/wake"

describe("findWake", () => {
  it.each(["Hello Dhvani", "hello dhwani", "Hey Dhvani!", "hi the vani", "Hello, Dhoni", "okay dhwani", "Namaste Dhvani", "dhwani"])(
    "wakes on %s",
    (t) => expect(findWake(t).woke).toBe(true),
  )

  it.each(["hello everyone", "I like Dhoni's batting", "what is the weather", "hey there", "vani"])("ignores %s", (t) =>
    expect(findWake(t).woke).toBe(false),
  )

  it("keeps the question said in the same breath", () => {
    const m = findWake("hello dhvani where does Ayush work")
    expect(m.rest).toBe("where does Ayush work")
    expect(isQuestion(m.rest)).toBe(true)
    expect(isQuestion(findWake("hello dhvani").rest)).toBe(false)
  })
})

describe("isGoodbye", () => {
  it.each(["bye", "Bye Dhvani", "okay bye", "goodbye.", "stop", "that's all, thanks", "no thank you", "bas"])("ends on %s", (t) => {
    expect(isGoodbye(t)).toBe(true)
  })
  it.each(["What did he build before stopping?", "Say bye to his old job", "Where does he work?", "stop the project list"])(
    "keeps going on %s",
    (t) => {
      expect(isGoodbye(t)).toBe(false)
    },
  )
})
