import type { KnowledgeContentType } from "@/lib/rag/types"

export type DhvaniChunk = {
  id: string
  title: string
  url: string
  type: KnowledgeContentType
  /** Title line, optional "Section:" line, a blank line, then the body. */
  text: string
}

export type DhvaniKnowledge = {
  updatedAt: string
  counts: { projects: number; articles: number; documents: number; chunks: number }
  chunks: DhvaniChunk[]
}
