import type { Project } from "@/content/types"

export const aiPortfolioAssistant: Project = {
  id: "project-ai-portfolio-assistant",
  slug: "ai-portfolio-assistant",
  contentType: "project",
  title: "Personal AI Assistant with RAG",
  summary:
    "This website's assistant: a Next.js chat that answers questions about my work only from my published portfolio content using retrieval-augmented generation (RAG), and cites its sources.",
  publicationStatus: "published",
  evidence: "Hands-on Implementation",
  organization: "Personal project",
  period: "2026",
  categories: ["AI", "Web App", "Architecture"],
  tags: ["Next.js", "Vercel AI SDK", "RAG", "Embeddings", "Upstash Vector", "Claude"],
  stack: [
    "Next.js 16 (App Router)",
    "TypeScript",
    "Vercel AI SDK v7",
    "Claude Haiku (answers), Google Gemma (fallback)",
    "Upstash Vector with built-in embeddings",
    "Upstash Redis (rate limiting)",
    "Tailwind CSS v4",
    "Vitest",
  ],
  featured: true,
  visual: { kind: "icon", icon: "sparkles" },
  updatedAt: "2026-11-29",
  sections: {
    problem:
      "Recruiters and engineers want quick, specific answers about my experience and projects. A chatbot that invents details would be worse than no chatbot, so every personal answer has to be grounded in content I have published.",
    challenge:
      "Making a language model answer only from my content, cite where each answer came from, say clearly when it doesn't know, stay up when a model provider is busy, and keep costs low.",
    contribution:
      "I designed and built the whole assistant: the chat UI, the streaming API route, the content model, the ingestion pipeline, retrieval, routing, citations, rate limiting and the tests.",
    architecture: `\`\`\`text
Question
  └─► chat API: validate ─► rate limit ─► check scope
        ├─ out of scope ─► fixed reply, no model call
        └─ in scope ─► search my published content
               ├─ relevant matches ─► model answers with source links
               │      (main model busy ─► fallback model answers)
               └─ nothing relevant ─► "I don't have that information"

Published content ─► search index kept in sync after each deploy
\`\`\``,
    decisions: `- **Retrieval instead of stuffing everything into the prompt.** The first version sent all my portfolio data with every request. RAG sends only the relevant parts, which scales to many articles and makes citations possible.
- **Scope checks before the model.** Off-topic questions get a fixed reply without calling the model, so staying on topic doesn't depend on the prompt alone.
- **No web search.** The assistant is about me, so answers come from my own content. General explanations are labelled as general knowledge.
- **A fallback model.** If the main model is busy, a second model answers instead of showing an error.
- **The index updates itself.** After a deploy the site notices changed content and updates only what changed, so I never reindex by hand.
- **Drafts stay private.** Only published content is ever searchable.`,
    tradeoffs: `- **Managed vector database vs Postgres with pgvector:** the managed option works well from serverless functions and has a free tier. pgvector would allow SQL joins, but needs a database to run.
- **Rule-based scope checks vs an LLM classifier:** rules are instant, free and easy to test, but miss nuance. A classifier understands intent better but adds latency, cost and another thing that can fail.
- **How strict retrieval is:** stricter matching means less wrong context but more "I don't know" answers. It needs tuning against real questions.`,
    limitations: `- Retrieval quality still needs tuning against real questions.
- The scope rules can misread unusual phrasing.
- Prompt-injection defences reduce risk but can't remove it.`,
    impact: null,
    lessons: null,
  },
  relatedArticles: [
    "article-building-ai-chat-interfaces",
    "article-vercel-ai-sdk-architecture",
    "article-embeddings-and-vector-databases",
    "article-building-rag-from-scratch",
    "article-keeping-knowledge-base-in-sync",
    "article-hybrid-ai-assistant",
    "article-testing-and-evaluating-rag",
    "article-ai-observability",
    "article-ai-application-security",
  ],
  todos: ["Lessons learned while building it, and any usage numbers you'd like to share once it has been live for a while."],
}
