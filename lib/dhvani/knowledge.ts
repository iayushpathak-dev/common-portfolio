import "server-only"

import { publishedArticles, publishedProjects } from "@/content"
import { ABOUT_AYUSH_FACTS, ABOUT_AYUSH_OPEN, ABOUT_AYUSH_UPDATED_AT, NOT_SHARED_YET, type AboutEntry } from "@/content/about-ayush"
import { buildKnowledgeDocuments } from "@/lib/rag/documents"
import { chunkDocument } from "@/lib/rag/chunk"
import { absoluteUrl } from "@/lib/site"
import type { KnowledgeDocument } from "@/lib/rag/types"
import type { DhvaniChunk, DhvaniKnowledge } from "@/lib/dhvani/types"

// Dhvani's whole memory. Built from the same published-only documents as the /assistant
// knowledge base (no drafts, no phone number), cut into small chunks and shipped to the
// browser as one static JSON file. Search and the model both run on the visitor's device.

const DHVANI_UPDATED_AT = "2026-12-19"

/** Who Dhvani is, so "who are you?" and "why no logo?" are answered from data, not invented. */
function identityDocument(): KnowledgeDocument {
  return {
    id: "dhvani-identity",
    title: "About Dhvani, the voice on this page",
    url: absoluteUrl("/lets-talk"),
    contentType: "profile",
    tags: ["Dhvani", "voice", "logo", "identity"],
    categories: ["Dhvani"],
    publicationStatus: "published",
    updatedAt: DHVANI_UPDATED_AT,
    text: [
      "I am Dhvani. Dhvani (ध्वनि) is the Hindi word for sound. I am Ayush Pathak's voice assistant and I only answer from his portfolio: his experience, projects, skills and articles.",
      "I don't have a logo because every AI logo looks the same: a circle, a sparkle or a swirl. I only have a voice. The line you see is the shirorekha, the top line of Hindi writing, and it moves when I speak.",
      "How I work: I run inside your browser. Ayush's portfolio is split into small chunks, I search them on your device, and a small open model writes the answer. There is no server and it costs $0. On phones I answer straight from the matching chunk, so it stays fast.",
      "If you ask me something that is not in Ayush's portfolio, I say I don't know.",
    ].join("\n\n"),
  }
}

/** One fact about Ayush per document, already in the third person Dhvani speaks in. */
function aboutDocument(entry: AboutEntry): KnowledgeDocument {
  return {
    // Unfilled entries rank lower, so a real fact always wins over "not shared yet".
    id: entry.answer ? `about-${entry.id}` : `about-open-${entry.id}`,
    title: entry.question,
    url: absoluteUrl("/about"),
    contentType: "profile",
    tags: ["About"],
    categories: ["About Ayush"],
    publicationStatus: "published",
    updatedAt: ABOUT_AYUSH_UPDATED_AT,
    text: [`Question: ${entry.question}`, `Also asked as: ${entry.variants.join(" | ")}`, `Answer: ${entry.answer || NOT_SHARED_YET}`].join("\n"),
  }
}

/** Long article bodies make answers slow and wordy when spoken, so chunks stay small. */
const MAX_CHARS = 700

export function buildDhvaniKnowledge(): DhvaniKnowledge {
  const docs = [
    identityDocument(),
    ...[...ABOUT_AYUSH_FACTS, ...ABOUT_AYUSH_OPEN].map(aboutDocument),
    ...buildKnowledgeDocuments(),
  ]
  const chunks: DhvaniChunk[] = docs.flatMap((doc) =>
    chunkDocument(doc, { maxChars: MAX_CHARS, overlapChars: 160 }).map((c) => ({
      id: c.id,
      title: doc.title,
      url: doc.url,
      type: doc.contentType,
      text: c.text,
    })),
  )
  return {
    updatedAt: DHVANI_UPDATED_AT,
    counts: {
      projects: publishedProjects().length,
      articles: publishedArticles().length,
      documents: docs.length,
      chunks: chunks.length,
    },
    chunks,
  }
}
