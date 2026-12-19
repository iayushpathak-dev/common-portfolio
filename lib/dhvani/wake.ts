// "Hello Dhvani" wake phrase. Speech recognition hears an unusual Hindi name in many ways
// ("Dhwani", "the Vani", "Divani", "Dhoni"), so the name side is loose and the greeting
// side is what keeps random speech from waking it.

const GREETING = "(?:hello|hallo|helo|hullo|hi|hii|hey|hay|ok|okay|namaste)"
const NAME = "(?:dhvani|dhwani|dhvni|dhavani|dhawani|dwani|dvani|the vani|di vani|divani|devani|dhani|dhoni|vani|varni|bani|funny|donny|tony)"
const WAKE = new RegExp(`\\b${GREETING}[\\s,.!]*${NAME}\\b[\\s,.!?]*`, "i")
/** The name on its own is enough when it is clearly the Hindi word. */
const NAME_ONLY = /\b(dhvani|dhwani|dhawani|dhavani)\b[\s,.!?]*/i

export type WakeMatch = { woke: boolean; rest: string }

/** Finds the wake phrase and returns whatever was said after it ("Hello Dhvani, where does he work?"). */
export function findWake(transcript: string): WakeMatch {
  const match = WAKE.exec(transcript) ?? NAME_ONLY.exec(transcript)
  if (!match) return { woke: false, rest: "" }
  return { woke: true, rest: transcript.slice(match.index + match[0].length).trim() }
}

/** Long enough after the wake phrase to be a question of its own. */
export const isQuestion = (rest: string) => rest.split(/\s+/).filter(Boolean).length >= 3

/** Ends a hands-free conversation: Dhvani goes back to waiting for "Hello Dhvani". */
const GOODBYE = /^(?:ok(?:ay)?[\s,.]+)?(?:bye|goodbye|good bye|bye bye|stop|stop listening|that's all|that is all|that's it|nothing|no thanks|no thank you|thanks bye|thank you bye|see you|alvida|bas|ruko)(?:[\s,.!]+(?:dhvani|dhwani|now|for now|thanks|thank you))*[\s.!]*$/i
export const isGoodbye = (text: string) => GOODBYE.test(text.trim())
