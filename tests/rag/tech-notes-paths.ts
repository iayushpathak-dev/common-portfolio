import { ARTICLES, PROJECTS, articleHref, projectHref } from "@/content"

/** Same list as lib/rag/learned.ts citablePaths, without the server-only Redis import. */
export function citablePathsForTest() {
  return [
    "/about", "/experience", "/resume", "/projects", "/blog",
    ...PROJECTS.filter((p) => p.publicationStatus === "published").map((p) => projectHref(p.slug)),
    ...ARTICLES.filter((a) => a.publicationStatus === "published").map((a) => articleHref(a.slug)),
  ]
}
