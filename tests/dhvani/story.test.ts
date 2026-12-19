import { createHash } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

import { DHVANI_LINES, DHVANI_STORY } from "@/content/dhvani-story"
import { buildStoryIndex, PROJECT_TOUR, reply, replyAudio } from "@/lib/dhvani/story"

const index = buildStoryIndex()
const said = (q: string) => {
  const r = reply(index, q)
  if (r.kind === "line") return `line:${r.line}`
  if (r.ids.join() === PROJECT_TOUR.join()) return "projects"
  return r.ids.length > 1 ? "full-story" : r.ids[0]
}

// Straight and roundabout ways of asking, with the part that should answer.
const CASES: [string, string][] = [
  ["Who is Ayush?", "intro"],
  // Asked on an iPhone and answered with the whole story: "more about Ayush" + a topic is the topic.
  ["Tell me more about Ayush project", "projects"],
  ["Tell me more about Ayush", "full-story"],
  ["Tell me about Ayush projects", "projects"],
  ["What has he built?", "projects"],
  ["What has Ayush made?", "projects"],
  ["Tell me about his work", "projects"],
  ["What projects has he done?", "projects"],
  ["Show me his projects", "projects"],
  ["Ayush ke projects batao", "projects"],
  ["tell me more about his project", "projects"],
  ["What is his latest project?", "biggest-project"],
  ["Tell me more about the store", "store"],
  ["Tell me about him", "intro"],
  ["Where is he from?", "roots"],
  ["Which city does he live in?", "roots"],
  ["Is Ayush from Uttarakhand?", "roots"],
  ["Which college did he go to?", "education"],
  ["What degree does he have?", "education"],
  ["What does he do on weekends?", "outside-work"],
  ["Does he have pets?", "outside-work"],
  ["What languages does he speak?", "outside-work"],
  ["How did he get into coding?", "how-it-started"],
  ["Where did he work before?", "before-fitpass"],
  ["What is QTickets?", "before-fitpass"],
  ["Where does he work?", "fitpass"],
  ["What's his current company?", "fitpass"],
  ["Does he mentor anyone?", "fitpass"],
  ["How many years of experience does he have?", "experience"],
  ["Is he senior?", "experience"],
  ["What are his achievements?", "impact"],
  ["What is he working on right now?", "biggest-project"],
  ["What's his best project?", "biggest-project"],
  ["What is a BFF?", "bff"],
  ["Has he done backend work?", "bff"],
  ["How fast is the FITPASS website?", "fitpass-website"],
  ["Tell me about the nutrition dashboard", "nutrition"],
  ["Has he built video calling?", "nutrition"],
  ["Has he built an e-commerce store?", "store"],
  ["Does he know machine learning or computer vision?", "face-check-in"],
  ["What is ABHA?", "health-id"],
  ["Has he built landing pages?", "built-for-change"],
  ["What is his tech stack?", "tech-stack"],
  ["Does he know Tailwind?", "tech-stack"],
  ["How good is he at Next.js?", "nextjs"],
  ["Does he know Python?", "certifications"],
  ["Does he have certifications?", "certifications"],
  ["Does he use Claude Code?", "ai-tools"],
  ["Is he an AI engineer?", "ai-journey"],
  ["Has he built a RAG chatbot?", "portfolio-assistant"],
  ["How were you built?", "how-dhvani-was-built"],
  ["Does he have a YouTube channel?", "youtube"],
  ["Has he written any blogs?", "writing"],
  ["What is he like to work with?", "work-style"],
  ["Why should I hire him?", "work-style"],
  ["What role is he looking for?", "whats-next"],
  ["What are his goals?", "whats-next"],
  ["Is he open to work?", "hiring"],
  ["What is his notice period?", "hiring"],
  ["How can I contact him?", "hiring"],
  ["Can he relocate?", "hiring"],
  ["Why don't you have a logo?", "about-dhvani"],
  ["What does Dhvani mean?", "about-dhvani"],
  ["Tell me everything about Ayush", "full-story"],
  ["What kind of developer is Ayush?", "intro"],
  ["Tell me something interesting", "how-dhvani-was-built"],
  ["Has he led a team?", "fitpass"],
  ["What is his biggest strength?", "work-style"],
  ["Tell me about his AI projects", "ai-journey"],
  ["Does he know Kubernetes?", "line:dont_know"],
  ["Hello", "line:hello"],
  ["Thank you", "line:bye"],
  ["What is his salary?", "line:private"],
  ["Is he married?", "line:private"],
  ["What's the weather in Delhi?", "line:dont_know"],
  ["Who won the cricket world cup?", "line:dont_know"],
  ["What is the capital of France?", "line:dont_know"],
  ["Write me a poem about cats", "line:dont_know"],
  ["What is the price of Bitcoin?", "line:dont_know"],
]

describe("Dhvani's story", () => {
  it.each(CASES)("%s -> %s", (q, expected) => {
    expect(said(q)).toBe(expected)
  })

  it("has a recording for every part and line, made from the current text", () => {
    const manifest = JSON.parse(readFileSync("public/dhvani/voice/manifest.json", "utf8")) as Record<string, string>
    const all = [
      ...DHVANI_STORY.map((p) => [p.id, p.text]),
      ...Object.entries(DHVANI_LINES).map(([k, v]) => [`line-${k}`, v]),
    ]
    for (const [id, text] of all) {
      expect(existsSync(`public/dhvani/voice/${id}.mp3`), `${id}.mp3`).toBe(true)
      // Changed text without a new recording: record the part again and update the manifest.
      expect(manifest[id], `${id} recording is out of date`).toBe(createHash("sha1").update(text).digest("hex").slice(0, 12))
    }
  })

  it("points every reply at a real file", () => {
    for (const [q] of CASES) for (const src of replyAudio(reply(index, q))) expect(existsSync(`public${src}`), src).toBe(true)
  })
})
