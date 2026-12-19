import { describe, expect, it } from "vitest"

import { findWake, isQuestion } from "@/lib/dhvani/wake"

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
