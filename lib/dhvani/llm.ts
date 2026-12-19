import type { MLCEngine } from "@mlc-ai/web-llm"

import { contextFor, I_DONT_KNOW, speakable, trimWords, type SearchResult } from "@/lib/dhvani/retrieve"

// Browser LLM mode: an open model runs on the visitor's GPU through WebGPU (WebLLM). The
// weights download once from Hugging Face and stay in the browser cache. No server, $0.

export const DHVANI_MODEL = {
  id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
  label: "Qwen2.5 1.5B Instruct",
  /** Rounded download size, shown before the visitor opts in. */
  downloadLabel: "about 1 GB",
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
    .catch((error) => {
      enginePromise = null
      throw error
    })
  return enginePromise
}

export async function isModelCached() {
  const { hasModelInCache } = await import("@mlc-ai/web-llm")
  return hasModelInCache(DHVANI_MODEL.id).catch(() => false)
}

export const SYSTEM_PROMPT = `You are Dhvani, the voice of Ayush Pathak's portfolio. Your answer is spoken aloud.
Rules:
- Use ONLY the facts in CONTEXT. Never add facts, numbers, names, companies or skills that are not written there.
- If CONTEXT does not answer the question, reply exactly: I don't know.
- Talk about Ayush in the third person (he, his).
- One or two short sentences, at most 35 words. Plain words. No lists, no links, no Markdown.`

export async function generateAnswer(engine: MLCEngine, question: string, result: SearchResult): Promise<string> {
  const reply = await engine.chat.completions.create({
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `CONTEXT:\n${contextFor(result)}\n\nQUESTION: ${question}` },
    ],
    temperature: 0.1,
    max_tokens: 90,
  })
  const text = speakable(reply.choices[0]?.message?.content ?? "")
  if (!text || /\bI (don't|do not) know\b/i.test(text)) return I_DONT_KNOW
  return trimWords(text, 45)
}
