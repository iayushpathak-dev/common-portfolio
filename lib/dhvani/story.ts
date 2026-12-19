import { ABOUT_AYUSH_PRIVATE } from "@/content/about-ayush"
import { DHVANI_LINES, DHVANI_STORY, FULL_STORY, type DhvaniLine, type StoryPart } from "@/content/dhvani-story"
import { buildIndex, search, type DhvaniIndex } from "@/lib/dhvani/retrieve"

// Picks what Dhvani says from Ayush's recorded story. Every reply is either one story part or
// one fixed line, so every reply has Dhvani's real recorded voice. The "Asked as" questions of
// each part are part of its search text, so a question asked in a roundabout way still lands
// on the right part. Anything the story doesn't cover gets "I don't know about that".

export type Reply = { kind: "part"; ids: string[] } | { kind: "line"; line: DhvaniLine }

export function buildStoryIndex(story: StoryPart[] = DHVANI_STORY): DhvaniIndex {
  return buildIndex(
    story.map((p) => ({
      // "s-" keeps retrieve's type weights (tech-, about-, index-) out of the story ranking.
      id: `s-${p.id}:0`,
      title: p.title,
      url: "/lets-talk",
      type: "profile",
      // The questions twice: they say what the part is for better than its own words do.
      text: [p.title, p.asked.join(" "), p.asked.join(" "), p.text].join("\n"),
    })),
  )
}

const GREETING = /^(hi|hello|hey|hii+|namaste|good (morning|afternoon|evening))\b[\s!.?]*(dhvani|dhwani)?[\s!.?]*$/i
const THANKS = /^(ok(ay)?[\s,]+)?(thanks|thank you|thank u|shukriya|dhanyavaad|great|nice|cool|awesome|perfect)\b/i
const EVERYTHING = /\b(tell me everything|everything about|full story|whole story|his story|complete story|sab kuch)\b/i
// "Tell me more about Ayush" is the whole story, but only when nothing follows: "Tell me more
// about Ayush project" is about his projects.
const ALL_ABOUT_HIM = /^(tell me )?(all|more) about (him|ayush)( pathak)?[\s?.!]*$/i

// "What has he built?", "his projects", "Ayush ke projects batao": a short tour of his main work.
// Only when the question names nothing more specific ("latest project", "the store").
const PROJECT_WORDS = new Set(["project", "projects", "work", "portfolio", "products", "apps", "things"])
const BUILD_VERBS = /\b(built|build|made|make|created|create|worked on)\b/i
const PROJECT_FILLER = new Set(
  "tell me more about please can you could show what are is his ayush ayush's ayushs pathak pathak's the all of some list give a few main major key has he did does do done so far any ke kya hai batao bataiye built build made make created create worked on".split(" "),
)
export const PROJECT_TOUR = ["biggest-project", "fitpass-website", "nutrition", "face-check-in", "portfolio-assistant"]
function isProjectsQuestion(q: string): boolean {
  const words = q.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean)
  const left = words.filter((w) => !PROJECT_FILLER.has(w))
  const named = words.some((w) => PROJECT_WORDS.has(w))
  return left.every((w) => PROJECT_WORDS.has(w)) && (named || (BUILD_VERBS.test(q) && /\b(he|ayush)\b/i.test(q)))
}
/** Phrases plain word search gets wrong ("open to work" is not about his work). */
const RULES: [RegExp, string][] = [
  [/\b(how (were|was|are) you (built|made|created)|how do you work|who (made|built|created|designed) you|what model)\b/i, "how-dhvani-was-built"],
  [/\b(who are you|your name|what are you|why (no|don't you have a) logo)\b/i, "about-dhvani"],
  [/\b(open to (work|new|opportunit|roles|jobs)|looking for (a |new )?(job|work)|available (for hire|to join)|can (we|i) hire)\b/i, "hiring"],
  [/\blanguages? (does|do|can) (he|ayush) speak|\bspeak (hindi|english)\b/i, "outside-work"],
]
const ABOUT_HIM_ONLY = /^(who is|tell me about|about|introduce)\s+(ayush|him|he)( pathak)?[\s?.!]*$/i

/** Lowest score that still counts as a match. Tuned on tests/dhvani/story.test.ts. */
export const MIN_SCORE = 2.5
export const MIN_COVERAGE = 0.6

export function reply(index: DhvaniIndex, question: string): Reply {
  const q = question.trim()
  if (!q) return { kind: "line", line: "hello" }
  if (GREETING.test(q)) return { kind: "line", line: "hello" }
  if (THANKS.test(q)) return { kind: "line", line: "bye" }
  if (ABOUT_AYUSH_PRIVATE.test(q)) return { kind: "line", line: "private" }
  if (EVERYTHING.test(q) || ALL_ABOUT_HIM.test(q)) return { kind: "part", ids: FULL_STORY }
  for (const [pattern, id] of RULES) if (pattern.test(q)) return { kind: "part", ids: [id] }
  if (ABOUT_HIM_ONLY.test(q)) return { kind: "part", ids: ["intro"] }
  if (isProjectsQuestion(q)) return { kind: "part", ids: PROJECT_TOUR }

  const result = search(index, q, 2)
  const top = result.results[0]
  if (!top || top.score < MIN_SCORE || result.coverage < MIN_COVERAGE) return { kind: "line", line: "dont_know" }
  return { kind: "part", ids: [top.chunk.id.slice(2).split(":")[0]] }
}

/** The words Dhvani says for a reply, for the subtitles and the browser-voice fallback. */
export function replyText(r: Reply): string[] {
  if (r.kind === "line") return [DHVANI_LINES[r.line]]
  return r.ids.map((id) => DHVANI_STORY.find((p) => p.id === id)?.text ?? "")
}

/** Where each recording lives: public/dhvani/voice/<id>.mp3, fixed lines as line-<name>.mp3. */
export function replyAudio(r: Reply): string[] {
  return r.kind === "line" ? [`/dhvani/voice/line-${r.line}.mp3`] : r.ids.map((id) => `/dhvani/voice/${id}.mp3`)
}
