import { afterEach, describe, expect, it, vi } from "vitest"

// Which model answers. No network calls: creating a model object doesn't call the API.

async function load() {
  vi.resetModules()
  return import("@/lib/rag/models")
}

const id = (m: unknown) => {
  const model = m as { provider: string; modelId: string }
  return `${model.provider.split(".")[0]}:${model.modelId}`
}

const GEMMA_THINKING = { google: { thinkingConfig: { thinkingLevel: "minimal" } } }

describe("model selection", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("keeps the original Gemini/Gemma setup when no Anthropic key is set", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "")
    vi.stubEnv("GEMINI_MODEL", "gemma-4-26b-a4b-it")
    vi.stubEnv("FALLBACK_MODEL", undefined as unknown as string)
    const { selectModels } = await load()
    const choice = selectModels()()
    expect(id(choice.model)).toBe("google:gemma-4-26b-a4b-it")
    expect(choice.providerOptions).toEqual(GEMMA_THINKING)
    expect(id(choice.fallback!.model)).toBe("google:gemini-3.1-flash-lite")
  })

  it("answers with Claude when the key is set, with the free Gemma model as fallback", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key")
    vi.stubEnv("ANSWER_MODEL", undefined as unknown as string)
    vi.stubEnv("GEMINI_MODEL", "gemma-4-26b-a4b-it")
    vi.stubEnv("FALLBACK_MODEL", undefined as unknown as string)
    const { selectModels } = await load()
    const choice = selectModels()()

    expect(id(choice.model)).toBe("anthropic:claude-haiku-5-5")
    expect(choice.tools).toEqual({}) // no web search tool
    expect(id(choice.fallback!.model)).toBe("google:gemma-4-26b-a4b-it")
    expect(choice.fallback!.providerOptions).toEqual(GEMMA_THINKING)
  })

  it("turns the fallback off when FALLBACK_MODEL is empty", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key")
    vi.stubEnv("FALLBACK_MODEL", "")
    const { selectModels } = await load()
    expect(selectModels()().fallback).toBeUndefined()
  })
})
