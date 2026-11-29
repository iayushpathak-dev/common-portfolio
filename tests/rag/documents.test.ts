import { describe, expect, it } from "vitest"

import { ARTICLES, PROJECTS } from "@/content"
import { FAQ } from "@/content/faq"
import { chunkDocument } from "@/lib/rag/chunk"
import { buildKnowledgeDocuments, documentProblem } from "@/lib/rag/documents"

const docs = buildKnowledgeDocuments()

describe("buildKnowledgeDocuments", () => {
  it("contains only published documents with unique ids and absolute urls", () => {
    expect(docs.length).toBeGreaterThan(0)
    expect(new Set(docs.map((d) => d.id)).size).toBe(docs.length)
    for (const d of docs) {
      expect(d.publicationStatus).toBe("published")
      expect(documentProblem(d)).toBeNull()
      expect(d.url).toMatch(/^https:\/\//)
    }
  })

  it("never includes draft or planned projects and articles", () => {
    const ids = new Set(docs.map((d) => d.id))
    for (const item of [...PROJECTS, ...ARTICLES]) {
      if (item.publicationStatus !== "published") expect(ids.has(item.id)).toBe(false)
    }
  })

  it("includes every published project and article", () => {
    const ids = new Set(docs.map((d) => d.id))
    for (const item of [...PROJECTS, ...ARTICLES]) {
      if (item.publicationStatus === "published") expect(ids.has(item.id)).toBe(true)
    }
  })

  it("leaves out TODO notes, phone numbers and secrets", () => {
    const all = docs.map((d) => d.text).join("\n")
    for (const p of PROJECTS) for (const todo of p.todos) expect(all).not.toContain(todo)
    expect(all).not.toMatch(/\+91|7906190479/)
    // Articles may name env variables in code samples, but no real key value may appear.
    expect(all).not.toMatch(/AIza[0-9A-Za-z_-]{20,}|sk-ant-[0-9A-Za-z_-]{10,}|(UPSTASH_[A-Z_]+|RAG_ADMIN_SECRET)\s*=\s*["']?[A-Za-z0-9]{16,}/)
  })

  it("leaves out interview-preparation material (kept privately in docs/)", () => {
    const all = docs.map((d) => d.text).join("\n")
    expect(all).not.toMatch(/interview/i)
    for (const a of ARTICLES) expect(a.body).not.toMatch(/^#+\s*interview/im)
  })

  it("covers the profile: about, current employer, skills and education", () => {
    const types = new Set(docs.map((d) => d.contentType))
    for (const t of ["profile", "experience", "skills", "education"]) expect(types.has(t as never)).toBe(true)
    expect(docs.find((d) => d.id === "experience-fitpass")?.text).toContain("Nov 2022")
  })
})

describe("documentProblem", () => {
  const valid = docs[0]

  it.each([
    [{ ...valid, id: "" }, "missing or invalid id"],
    [{ ...valid, id: "Bad ID!" }, "missing or invalid id"],
    [{ ...valid, title: " " }, "missing title"],
    [{ ...valid, url: "/relative" }, "missing or relative url"],
    [{ ...valid, text: "" }, "empty text"],
    [{ ...valid, publicationStatus: "draft" as const }, "status is draft"],
  ])("rejects malformed documents (%#)", (doc, reason) => {
    expect(documentProblem(doc)).toBe(reason)
  })
})

describe("FAQ knowledge", () => {
  const faqDocs = docs.filter((d) => d.contentType === "faq" && d.id.startsWith("faq-"))
  const publicPaths = new Set([
    "/about",
    "/experience",
    "/resume",
    "/projects",
    "/blog",
    ...PROJECTS.filter((p) => p.publicationStatus === "published").map((p) => `/projects/${p.slug}`),
    ...ARTICLES.filter((a) => a.publicationStatus === "published").map((a) => `/blog/${a.slug}`),
  ])

  it("indexes every FAQ entry as its own document", () => {
    expect(faqDocs.length).toBe(FAQ.length)
    for (const d of faqDocs) expect(d.id).toMatch(/^faq-[a-z0-9-]+$/)
  })

  it("cites only pages that exist publicly", () => {
    for (const entry of FAQ) expect(publicPaths.has(entry.href), entry.id).toBe(true)
  })

  it("embeds the question, its variants and the answer together", () => {
    const doc = faqDocs.find((d) => d.id === "faq-who-is-ayush")!
    expect(doc.text).toContain("Question: Who is Ayush Pathak?")
    expect(doc.text).toContain("Tell me about yourself")
    expect(doc.text).toContain("Answer: ")
  })

  it("keeps each question and its answer in a single chunk", () => {
    for (const d of faqDocs) expect(chunkDocument(d).length, d.id).toBe(1)
  })
})

describe("article and project index documents", () => {
  it("lists every published article (and no drafts), one section per category", async () => {
    const { articleIndexDocument } = await import("@/lib/rag/documents")
    const { publishedArticles, ARTICLES } = await import("@/content")
    const index = articleIndexDocument()!
    for (const a of publishedArticles()) expect(index.text).toContain(a.title)
    for (const a of ARTICLES.filter((x) => x.publicationStatus !== "published")) expect(index.text).not.toContain(a.title)
    const nextjs = publishedArticles().filter((a) => a.category === "Next.js")
    expect(nextjs.length).toBeGreaterThan(1)
    const { chunkDocument } = await import("@/lib/rag/chunk")
    const section = chunkDocument(index).find((c) => c.text.includes("Next.js articles"))!
    for (const a of nextjs) expect(section.text).toContain(a.title)
  })

  it("is part of the indexed knowledge base", () => {
    expect(docs.some((d) => d.id === "index-articles")).toBe(true)
    expect(docs.some((d) => d.id === "index-projects")).toBe(true)
  })
})
