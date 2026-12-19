import type { DhvaniChunk } from "@/lib/dhvani/types"

// On-device search for Dhvani. Plain BM25 over the portfolio chunks: no embeddings model to
// download, so it works the instant the page opens, on any phone. It also decides when a
// question is outside the portfolio, so Dhvani says "I don't know" instead of guessing.

export const I_DONT_KNOW = "I don't know. I only know Ayush's work, his projects, skills and articles."

const STOPWORDS = new Set(
  (
    "a an the and or but if of to in on at by for with from as is are was were be been being am do does did " +
    "have has had i me my you your yours he him his she her it its we us our they them their this that these those " +
    "what which who whom whose when where why how can could would should will shall may might must " +
    "tell say said about please know any some all more most much many very just also too so than then there here " +
    "ayush ayush's pathak dhvani hey hi hello ok okay yes no not into out up down over again give show me let lets " +
    "kya hai ka ki ke ko mein se aur bhi batao bata"
  ).split(" "),
)

/** A few everyday words people use for things the portfolio names differently. */
const SYNONYMS: Record<string, string[]> = {
  work: ["experience", "current", "role"],
  job: ["experience", "work"],
  jobs: ["experience", "work"],
  company: ["experience", "work"],
  companies: ["experience"],
  employer: ["experience"],
  career: ["experience"],
  blog: ["article", "articles"],
  blogs: ["article", "articles"],
  post: ["article"],
  posts: ["article", "articles"],
  written: ["article", "articles"],
  write: ["article", "articles"],
  built: ["project", "projects", "build"],
  build: ["project", "projects"],
  made: ["project", "projects"],
  college: ["education"],
  degree: ["education"],
  study: ["education"],
  studied: ["education"],
  university: ["education"],
  contact: ["email", "linkedin"],
  reach: ["contact", "email"],
  hire: ["open", "contact"],
  logo: ["logo", "shirorekha"],
  name: ["dhvani"],
}

function stem(word: string) {
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3)
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2)
  if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2)
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1)
  return word
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/next\.js/g, "nextjs")
    .replace(/react\.js/g, "react")
    .replace(/node\.js/g, "node")
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map(stem)
}

type IndexedChunk = { chunk: DhvaniChunk; tf: Map<string, number>; length: number; titleTokens: Set<string> }

export type DhvaniIndex = {
  chunks: IndexedChunk[]
  df: Map<string, number>
  avgLength: number
}

export function buildIndex(chunks: DhvaniChunk[]): DhvaniIndex {
  const df = new Map<string, number>()
  const indexed = chunks.map((chunk) => {
    const tokens = tokenize(chunk.text)
    const tf = new Map<string, number>()
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1)
    return { chunk, tf, length: tokens.length, titleTokens: new Set(tokenize(chunk.title)) }
  })
  const avgLength = indexed.reduce((n, c) => n + c.length, 0) / Math.max(indexed.length, 1)
  return { chunks: indexed, df, avgLength }
}

const idf = (index: DhvaniIndex, term: string) => {
  const n = index.chunks.length
  const df = index.df.get(term) ?? 0
  return Math.log(1 + (n - df + 0.5) / (df + 0.5))
}

const LIST_WORDS = new Set(["project", "article", "blog", "built", "build", "made", "written", "write", "post", "list", "other", "done", "latest", "recent"].map(stem))

/** First-hand facts beat general notes; list pages only win when nothing more specific matches. */
function typeWeight(chunk: DhvaniChunk) {
  if (chunk.id.startsWith("tech-")) return 0.75
  if (chunk.id.startsWith("index-")) return 0.85
  if (chunk.type === "article") return 0.9
  return 1
}

export type SearchResult = {
  results: { chunk: DhvaniChunk; score: number }[]
  /** Share (0..1) of the question's meaning, weighted by rarity, that the portfolio contains at all. */
  coverage: number
  terms: string[]
}

export function search(index: DhvaniIndex, question: string, limit = 4): SearchResult {
  const base = [...new Set(tokenize(question))]
  const expanded = [...new Set([...base, ...base.flatMap((t) => (SYNONYMS[t] ?? []).map(stem))])]

  // Coverage looks at the words the person actually said: a question whose rare words are
  // nowhere in the portfolio (weather, cricket, Paris) is out of scope.
  const totalWeight = base.reduce((n, t) => n + idf(index, t), 0)
  const knownWeight = base
    .filter((t) => index.df.has(t) || (SYNONYMS[t] ?? []).some((s) => index.df.has(stem(s))))
    .reduce((n, t) => n + idf(index, t), 0)
  const coverage = totalWeight === 0 ? 0 : knownWeight / totalWeight

  // "What projects have you built?" asks for the list itself.
  const listQuestion = base.length > 0 && base.every((t) => LIST_WORDS.has(t))

  const k1 = 1.4
  const b = 0.75
  const scored = index.chunks.map((c) => {
    let score = 0
    for (const term of expanded) {
      const f = c.tf.get(term)
      if (!f) continue
      const weight = base.includes(term) ? 1 : 0.5
      score += weight * idf(index, term) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * c.length) / index.avgLength)))
      if (c.titleTokens.has(term)) score += weight * idf(index, term) * 0.8
    }
    return { chunk: c.chunk, score: score * typeWeight(c.chunk) * (listQuestion && c.chunk.id.startsWith("index-") ? 3 : 1) }
  })

  const results = scored
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
  return { results, coverage, terms: base }
}

/** Minimums tuned on the questions in tests/dhvani. Below either one, Dhvani says it doesn't know. */
export const MIN_COVERAGE = 0.7
export const MIN_SCORE = 3

export function isAnswerable(result: SearchResult) {
  return result.results.length > 0 && result.coverage >= MIN_COVERAGE && result.results[0].score >= MIN_SCORE
}

const GREETING = /^(hi|hello|hey|namaste|hii+|good (morning|afternoon|evening))\b[\s!.?]*$/i
const THANKS = /^(thanks|thank you|thank u|shukriya|dhanyavaad|great|nice|cool|awesome)\b/i
const IDENTITY = /\b(who are you|your name|what are you|how do you work|how were you (made|built)|are you (an? )?(ai|bot|robot|human))\b/i

/** Small talk that needs no search. Returns null for a real question. */
export function smallTalk(question: string): string | null {
  const q = question.trim()
  if (GREETING.test(q)) return "Hi, I'm Dhvani, Ayush's voice. Ask me about his work, projects or articles."
  if (THANKS.test(q)) return "Happy to help. Ask me anything else about Ayush's work."
  if (IDENTITY.test(q))
    return "I'm Dhvani, which means sound in Hindi. I'm Ayush's voice assistant, and I only answer from his portfolio."
  return null
}

/** Text that reads well aloud: no Markdown, no links, no code. */
export function speakable(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\(?https?:\/\/\S+\)?/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/[*_>|#]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** Labels the knowledge base adds for the model; they make no sense read aloud. */
const META = /^(Organisation|Evidence|Label|Type|Question|Also asked as|Section|Technology stack|Status of each topic|The full list)\b/i

const sentences = (text: string) =>
  speakable(text)
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12 && !META.test(s))

function body(chunk: DhvaniChunk) {
  const parts = chunk.text.split("\n\n")
  return (parts.length > 1 ? parts.slice(1).join("\n\n") : chunk.text)
    .split("\n")
    .filter((line) => !META.test(line.trim()))
    .join("\n")
}

/** "- Title (https://...): summary" lines of the project and article lists. */
const LIST_ITEM = /^- (.+?) \(https?:\/\/[^)]+\):/

/**
 * For "what have you written about RAG?" the list pages hold the answer as titles. Names the
 * items whose line mentions the question's words, or the first few when the question is generic.
 */
function listAnswer(index: DhvaniIndex, result: SearchResult, top: DhvaniChunk): string | null {
  const docId = top.id.split(":")[0]
  const lines = index.chunks
    .filter((c) => c.chunk.id.startsWith(`${docId}:`))
    .flatMap((c) => c.chunk.text.split("\n"))
    .filter((l) => LIST_ITEM.test(l))
  if (lines.length === 0) return null
  const topical = result.terms.filter((t) => !["project", "article", "blog", "written", "write", "built", "build", "work", "post", "made"].includes(t))
  const matching = topical.length
    ? lines.filter((l) => topical.some((t) => tokenize(l).includes(t)))
    : lines
  const kind = docId === "index-projects" ? "projects" : "articles"
  const total = /\((\d+) in total\)/.exec(index.chunks.find((c) => c.chunk.id === `${docId}:0`)?.chunk.text ?? "")?.[1]
  const names = (matching.length ? matching : lines).slice(0, 3).map((l) => LIST_ITEM.exec(l)![1])
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]
  if (topical.length && matching.length)
    return `Ayush has ${matching.length} ${matching.length === 1 ? kind.slice(0, -1) : kind} on this: ${list}.`
  return `Ayush has ${total ?? lines.length} ${kind}. A few of them: ${list}.`
}

/**
 * Instant mode: answers with the best sentences of the best chunk, word for word. Nothing is
 * generated, so it can't invent anything. FAQ chunks already hold a written answer.
 */
export function extractiveAnswer(index: DhvaniIndex, result: SearchResult, maxWords = 45): string {
  if (!isAnswerable(result)) return I_DONT_KNOW
  const top = result.results[0].chunk
  if (top.id.startsWith("index-")) {
    const list = listAnswer(index, result, top)
    if (list) return trimWords(list, maxWords)
  }
  const faq = /Answer:\s*([\s\S]+)$/.exec(top.text)
  const pool = faq ? sentences(faq[1]) : sentences(body(top))
  if (pool.length === 0) return I_DONT_KNOW

  const terms = new Set(result.terms)
  const ranked = faq
    ? pool.map((s, i) => ({ s, i, score: -i }))
    : pool.map((s, i) => ({ s, i, score: tokenize(s).filter((t) => terms.has(t)).length - i * 0.01 }))
  const picked = ranked.sort((a, b) => b.score - a.score).slice(0, 2).sort((a, b) => a.i - b.i)

  const words: string[] = []
  for (const { s } of picked) {
    const w = s.split(" ")
    if (words.length > 0 && words.length + w.length > maxWords) break
    words.push(...w)
  }
  return trimWords(words.join(" "), maxWords)
}

export function trimWords(text: string, maxWords: number) {
  const words = text.split(/\s+/)
  if (words.length <= maxWords) return text
  const cut = words.slice(0, maxWords).join(" ")
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "))
  return end > 40 ? cut.slice(0, end + 1) : `${cut.replace(/[,;:]$/, "")}.`
}

/** The chunks the model sees, numbered, plain text. */
export function contextFor(result: SearchResult, maxChars = 2400) {
  let used = 0
  const parts: string[] = []
  for (const { chunk } of result.results) {
    const text = speakable(chunk.text)
    if (used + text.length > maxChars && parts.length > 0) break
    parts.push(`[${parts.length + 1}] ${text}`)
    used += text.length
  }
  return parts.join("\n\n")
}

/** Words a grounded spoken answer may use even if the chunks don't. */
const FREE_WORDS = new Set(
  ["work", "worked", "works", "build", "built", "builds", "written", "wrote", "writes", "focus", "focusing", "specifically",
   "also", "discussed", "including", "company", "years", "year", "since", "currently", "experience", "role", "known"].map(stem),
)

/**
 * Checks a model answer against the chunks it was given. Every name, acronym and number must
 * appear in the context, and almost every other content word too. A small model that "fills
 * in" (RAG = "Recurrent Attention Graph") fails this check and the chunk is read out instead.
 */
export function isGrounded(answer: string, context: string, question: string): boolean {
  const known = new Set([...tokenize(context), ...tokenize(question)])
  const lowerContext = context.toLowerCase()

  // Names, acronyms and numbers: exact presence in the context.
  const strict = answer
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9+#]+|[^A-Za-z0-9+#]+$/g, ""))
    .filter((w, i, all) => w && (/\d/.test(w) || (/^[A-Z]/.test(w) && i > 0 && !/[.!?]$/.test(all[i - 1]))))
    .filter((w) => !["I", "He", "His", "Ayush", "Dhvani", "AI"].includes(w))
  if (strict.some((w) => !lowerContext.includes(w.toLowerCase()) && !question.toLowerCase().includes(w.toLowerCase())))
    return false

  const words = tokenize(answer).filter((w) => !FREE_WORDS.has(w))
  if (words.length === 0) return true
  const unknown = words.filter((w) => !known.has(w))
  return unknown.length / words.length <= 0.2
}

/** List questions ("what have you written about RAG?") are answered from data, never by the model. */
export function isListAnswer(result: SearchResult) {
  return result.results[0]?.chunk.id.startsWith("index-") ?? false
}
