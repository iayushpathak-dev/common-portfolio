import type { MLCEngine } from "@mlc-ai/web-llm"

import { contextFor, I_DONT_KNOW, isGrounded, speakable, trimWords, type SearchResult } from "@/lib/dhvani/retrieve"

// Browser LLM mode: an open model runs on the visitor's GPU through WebGPU (WebLLM). The
// weights download once from Hugging Face and stay in the browser cache. No server, $0.

// First pick was Qwen2.5 1.5B. On a laptop with an Intel Iris Xe GPU its first answer ran for
// 28 seconds and then Windows reset the GPU (DXGI_ERROR_DEVICE_HUNG, "Device was lost"). The
// 0.5B model with a shorter context fits integrated GPUs, which is what most visitors have.
export const DHVANI_MODEL = {
  id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
  label: "Qwen2.5 0.5B Instruct",
  /** Rounded download size, shown before the visitor opts in. */
  downloadLabel: "about 280 MB",
} as const

export type LoadProgress = { progress: number; text: string }

/** WebGPU is the only requirement. Phones and in-app browsers without it stay in instant mode. */
export async function canRunBrowserLlm(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("gpu" in navigator)) return false
  try {
    const gpu = (navigator as Navigator & { gpu: { requestAdapter(): Promise<unknown> } }).gpu
    return (await gpu.requestAdapter()) != null
  } catch {
    return false
  }
}

let enginePromise: Promise<MLCEngine> | null = null

export function loadEngine(onProgress: (p: LoadProgress) => void): Promise<MLCEngine> {
  enginePromise ??= import("@mlc-ai/web-llm")
    .then(({ CreateMLCEngine }) =>
      CreateMLCEngine(DHVANI_MODEL.id, {
        initProgressCallback: (r) => onProgress({ progress: r.progress, text: r.text }),
      }),
    )
    .then(async (engine) => {
      // Warm-up: the first generation compiles the GPU shaders. Doing it now, while the loading
      // text is still on screen, keeps the visitor's first real question fast.
      onProgress({ progress: 1, text: "Warming up" })
      await engine.chat.completions.create({ messages: [{ role: "user", content: "Hi" }], max_tokens: 1 })
      await engine.resetChat()
      return engine
    })
    .catch((error) => {
      enginePromise = null
      throw error
    })
  return enginePromise
}

/** After a lost GPU device the engine is unusable; the next load starts from scratch. */
export function forgetEngine() {
  enginePromise = null
}

export async function isModelCached() {
  const { hasModelInCache } = await import("@mlc-ai/web-llm")
  return hasModelInCache(DHVANI_MODEL.id).catch(() => false)
}

/**
 * Prompt size is the main cost on integrated GPUs: on Ayush's Iris Xe, prefill ran at ~66
 * tokens/s, so 1500 characters of context (~450 tokens) took ~7 s before the first word.
 * The best two chunks are almost always enough for a one-sentence spoken answer.
 */
const CONTEXT_CHARS = 900

export const SYSTEM_PROMPT = `You are Dhvani, the voice of Ayush Pathak's portfolio. Your answer is spoken aloud.
Rules:
- Use ONLY the facts in CONTEXT. Never add facts, numbers, names, companies or skills that are not written there.
- If CONTEXT does not answer the question, reply exactly: I don't know.
- Talk about Ayush in the third person (he, his).
- One or two short sentences, at most 35 words. Plain words. No lists, no links, no Markdown.`

export type LlmAnswer = { text: string; grounded: boolean; raw: string }

/** Returns the model's answer and whether it passed the grounding check against its context. */
export async function generateAnswer(engine: MLCEngine, question: string, result: SearchResult): Promise<LlmAnswer> {
  const context = contextFor(result, CONTEXT_CHARS)
  const reply = await engine.chat.completions.create({
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `CONTEXT:\n${context}\n\nQUESTION: ${question}` },
    ],
    temperature: 0.1,
    max_tokens: 90,
  })
  const raw = speakable(reply.choices[0]?.message?.content ?? "")
  if (!raw || /\bI (don't|do not) know\b/i.test(raw)) return { text: I_DONT_KNOW, grounded: true, raw }
  const text = trimWords(raw, 45)
  return { text, grounded: isGrounded(text, context, question), raw }
}

export type StreamedAnswer = {
  /** Sentences that passed the check and were handed to the voice, in order. */
  spoken: string[]
  /** False when a sentence failed the grounding check; generation was stopped there. */
  grounded: boolean
  /** The model said it doesn't know before saying anything else. */
  dontKnow: boolean
  /** Time to the first spoken sentence, for the build log. */
  firstSentenceMs: number | null
  raw: string
}

const SENTENCE = /^([\s\S]*?[.!?])\s+/

/**
 * Streams the answer and hands over each sentence as soon as it is complete and has passed
 * the grounding check, so Dhvani starts talking after the first sentence instead of the last.
 * A sentence that fails the check stops generation: nothing unchecked is ever spoken.
 */
export async function streamAnswer(
  engine: MLCEngine,
  question: string,
  result: SearchResult,
  onSentence: (sentence: string) => void,
): Promise<StreamedAnswer> {
  const context = contextFor(result, CONTEXT_CHARS)
  const started = performance.now()
  const answer: StreamedAnswer = { spoken: [], grounded: true, dontKnow: false, firstSentenceMs: null, raw: "" }
  let words = 0
  let buffer = ""

  // Returns false when generation should stop.
  const take = (rawSentence: string): boolean => {
    const sentence = speakable(rawSentence)
    if (!sentence) return true
    if (/\bI (don't|do not) know\b/i.test(sentence)) {
      if (answer.spoken.length === 0) answer.dontKnow = true
      return false
    }
    if (!isGrounded(sentence, context, question)) {
      answer.grounded = false
      return false
    }
    answer.spoken.push(sentence)
    answer.firstSentenceMs ??= Math.round(performance.now() - started)
    onSentence(sentence)
    words += sentence.split(/\s+/).length
    return words < 45
  }

  const stream = await engine.chat.completions.create({
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `CONTEXT:\n${context}\n\nQUESTION: ${question}` },
    ],
    temperature: 0.1,
    max_tokens: 90,
    stream: true,
  })

  let open = true
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content ?? ""
    answer.raw += delta
    buffer += delta
    let match: RegExpExecArray | null
    while (open && (match = SENTENCE.exec(buffer))) {
      buffer = buffer.slice(match[0].length)
      open = take(match[1])
    }
    if (!open) {
      await engine.interruptGenerate()
      break
    }
  }
  if (open && buffer.trim()) take(buffer)
  return answer
}
