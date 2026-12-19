import { buildDhvaniKnowledge } from "@/lib/dhvani/knowledge"

// Prerendered at build time: a static file that Dhvani downloads once and searches in the browser.
export function GET() {
  return Response.json(buildDhvaniKnowledge(), {
    headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
  })
}
