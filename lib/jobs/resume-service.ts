import "server-only"

import { randomUUID } from "node:crypto"
import { anthropic } from "@ai-sdk/anthropic"
import { google } from "@ai-sdk/google"
import { Ratelimit } from "@upstash/ratelimit"
import { generateText, type LanguageModel } from "ai"

import {
  buildResumePrompt,
  humanizeResume,
  parseResumeReply,
  resumeToText,
  RESUME_INSTRUCTIONS,
  unknownEmployers,
  type SavedResume,
  type TailorInput,
} from "@/lib/jobs/resume"
import { ANSWER_MODEL, GEMINI_MODEL, usesClaude } from "@/lib/model"
import { createMemoryRateLimiter, type RateLimiter } from "@/lib/rate-limit"
import { getRedis } from "@/lib/redis"

const KEY = "fj:resumes"
export const MAX_RESUMES = 100

/** Claude writes better resumes than the small fallback models. RESUME_MODEL overrides it. */
export function resumeModel(): { model: LanguageModel; name: string } {
  if (usesClaude()) {
    const name = process.env.RESUME_MODEL ?? ANSWER_MODEL
    return { model: anthropic(name), name }
  }
  return { model: google(GEMINI_MODEL), name: GEMINI_MODEL }
}

export type Generate = (args: { instructions: string; prompt: string }) => Promise<string>

const defaultGenerate: Generate = async ({ instructions, prompt }) => {
  const { model } = resumeModel()
  const { text } = await generateText({ model, instructions, prompt, maxOutputTokens: 4000, temperature: 0.3, timeout: 55_000 })
  return text
}

/** Writes one tailored resume. Retries once if the reply can't be parsed or names an unknown employer. */
export async function tailorResume(
  input: TailorInput,
  generate: Generate = defaultGenerate,
): Promise<{ ok: true; value: Omit<SavedResume, "id" | "createdAt"> } | { ok: false; error: string }> {
  const prompt = buildResumePrompt(input)
  let lastError = "Couldn't write the resume. Try again."
  for (let attempt = 0; attempt < 2; attempt++) {
    const extra = attempt === 0 ? "" : `\n\nYour last reply was rejected (${lastError}). Follow the rules exactly and reply with JSON only.`
    let reply: string
    try {
      reply = await generate({ instructions: RESUME_INSTRUCTIONS, prompt: prompt + extra })
    } catch (error) {
      console.error(JSON.stringify({ event: "resume_generate_error", error: String(error).slice(0, 200) }))
      return { ok: false, error: "The AI model is busy or failed. Try again in a minute." }
    }
    const parsed = parseResumeReply(reply)
    if (!parsed.ok) {
      lastError = parsed.error
      continue
    }
    const made = unknownEmployers(parsed.value)
    if (made.length) {
      lastError = `it listed employers that aren't in the facts: ${made.join(", ")}`
      continue
    }
    const { resume, replaced } = humanizeResume(parsed.value)
    return {
      ok: true,
      value: {
        ...resume,
        company: input.company,
        role: input.role,
        applicationId: input.applicationId,
        model: resumeModel().name,
        cleaned: replaced,
        text: resumeToText(resume),
      },
    }
  }
  return { ok: false, error: lastError }
}

// ---------- Storage ----------

export interface ResumeStore {
  list(): Promise<SavedResume[]>
  save(resume: SavedResume): Promise<void>
  remove(id: string): Promise<void>
  count(): Promise<number>
}

export function createMemoryResumeStore(): ResumeStore {
  const rows = new Map<string, SavedResume>()
  return {
    async list() {
      return [...rows.values()].sort((a, b) => b.createdAt - a.createdAt)
    },
    async save(r) {
      rows.set(r.id, structuredClone(r))
    },
    async remove(id) {
      rows.delete(id)
    },
    async count() {
      return rows.size
    },
  }
}

const devStore = globalThis as typeof globalThis & { __devResumeStore?: ResumeStore }

export function getResumeStore(): ResumeStore | null {
  const redis = getRedis()
  if (redis) {
    return {
      async list() {
        const all = (await redis.hgetall<Record<string, unknown>>(KEY)) ?? {}
        return Object.values(all)
          .flatMap((v) => {
            try {
              return [(typeof v === "string" ? JSON.parse(v) : v) as SavedResume]
            } catch {
              return []
            }
          })
          .sort((a, b) => b.createdAt - a.createdAt)
      },
      async save(r) {
        await redis.hset(KEY, { [r.id]: JSON.stringify(r) })
      },
      async remove(id) {
        await redis.hdel(KEY, id)
      },
      async count() {
        return redis.hlen(KEY)
      },
    }
  }
  return process.env.NODE_ENV === "development" ? (devStore.__devResumeStore ??= createMemoryResumeStore()) : null
}

export const newResumeId = () => randomUUID().replace(/-/g, "").slice(0, 16)

// Each resume is a paid model call, so even a logged-in session gets a ceiling.
let limiter: RateLimiter | undefined
export function getResumeRateLimiter(): RateLimiter {
  if (limiter) return limiter
  const redis = getRedis()
  if (redis) {
    const rl = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(20, "1 h"), prefix: "rl:findjobs-resume" })
    limiter = { kind: "redis", limit: (key) => rl.limit(key) }
  } else {
    limiter = createMemoryRateLimiter(20, 60 * 60 * 1000)
  }
  return limiter
}
