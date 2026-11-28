import "server-only"

import { anthropic } from "@ai-sdk/anthropic"
import { google } from "@ai-sdk/google"
import type { LanguageModel, ProviderMetadata, ToolSet } from "ai"

import { ANSWER_MODEL, FALLBACK_MODEL, GEMINI_MODEL, usesClaude } from "@/lib/model"

export type ModelChoice = {
  model: LanguageModel
  tools: ToolSet
  providerOptions?: ProviderMetadata
  /**
   * Used when the primary model fails before answering (e.g. Google's "high demand" 503 on
   * free models), so a busy provider doesn't fail the visitor's question.
   */
  fallback?: Omit<ModelChoice, "fallback">
}

/** Picks the model that answers. Answers come from the portfolio only; there is no web search. */
export type ModelFactory = () => ModelChoice

const IS_GEMINI = GEMINI_MODEL.startsWith("gemini-")

// Gemma thinks by default and the hidden reasoning counts against maxOutputTokens: a measured
// request spent 998 of 1000 tokens thinking and returned no text. "minimal" turns that off
// (Gemma rejects "low" and thinkingBudget with a 400). Gemini models keep the SDK's default.
const gemmaThinking: ProviderMetadata = { google: { thinkingConfig: { thinkingLevel: "minimal" } } }
const providerOptions: ProviderMetadata | undefined = IS_GEMINI ? undefined : gemmaThinking

/** A different Google model to answer with when the primary one is busy or failing. */
const googleFallback = (primary: string): ModelChoice["fallback"] => {
  if (!FALLBACK_MODEL || FALLBACK_MODEL === primary) return undefined
  const options = FALLBACK_MODEL.startsWith("gemini-") ? undefined : gemmaThinking
  return { model: google(FALLBACK_MODEL), tools: {}, providerOptions: options }
}

export const googleModels: ModelFactory = () => ({
  model: google(GEMINI_MODEL),
  tools: {},
  providerOptions,
  fallback: googleFallback(GEMINI_MODEL),
})

/** Claude answers; a Google model answers if Claude fails before replying. */
export const claudeModels: ModelFactory = () => ({
  model: anthropic(ANSWER_MODEL),
  tools: {},
  fallback: googleFallback(ANSWER_MODEL),
})

/** Claude when ANTHROPIC_API_KEY is set, otherwise the original Gemini/Gemma setup. */
export const selectModels = (): ModelFactory => (usesClaude() ? claudeModels : googleModels)
