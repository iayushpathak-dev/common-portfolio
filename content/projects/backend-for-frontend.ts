import type { Project } from "@/content/types"

export const backendForFrontend: Project = {
  id: "project-backend-for-frontend",
  slug: "backend-for-frontend",
  contentType: "project",
  title: "Backend-for-Frontend Architecture",
  aka: "BFF layer",
  summary:
    "A Backend-for-Frontend built with Next.js Route Handlers in the FITPASS website: one entry point for the backend APIs, older responses filtered and reshaped for the UI, per-partner UI config, third-party APIs wrapped in our own response shape, and gRPC event tracking.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Architecture", "Integrations"],
  tags: ["Next.js", "Route Handlers", "BFF", "gRPC", "API design"],
  stack: ["Next.js Route Handlers", "JavaScript", "gRPC", "REST APIs"],
  featured: true,
  visual: {
    kind: "diagram",
    clients: ["Web", "Partner apps"],
    hub: "BFF (Route Handlers)",
    backends: ["REST APIs", "Third-party APIs", "gRPC events"],
  },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "The FITPASS website and partner apps talk to many backends: older APIs, newer services, gRPC services and third-party APIs. Their responses were built for other clients, often carried more than the UI needed, and differed in shape from one API to the next.",
    challenge:
      "Browsers can't call gRPC, shouldn't see backend URLs or keys, and shouldn't have to deal with each API's quirks. Every partner also needs its own UI behaviour from the same screens.",
    contribution: `I built the BFF layer in the website with Next.js Route Handlers:

- One entry point: the browser asks for data by name, and the server works out which backend to call and which credentials to add, so pages never know where data comes from.
- Filtered responses: responses from older APIs are trimmed on the server, so the UI gets only the fields it uses.
- Per-partner UI config: config for each partner is added on top of the API data, so the same screens show the right branding, steps and options for each partner.
- Third-party APIs: services like maps, bot protection and file uploads are wrapped on the server. Keys stay on the server, and each response is **reshaped into our own format**, so the UI doesn't depend on any vendor's response shape.
- gRPC event tracking: website events arrive as plain JSON and the server sends them on as gRPC calls, with the protobuf contract kept entirely on the server.`,
    architecture: `\`\`\`text
Web / partner apps ──HTTP──► BFF (Next.js Route Handlers)
                               │
                               ├─ backend APIs
                               │     ├─ credentials added on the server
                               │     ├─ responses trimmed to what the UI needs
                               │     └─ per-partner UI config merged in
                               │
                               ├─ third-party APIs
                               │     └─ keys on server, response reshaped to our format
                               │
                               └─ events ──gRPC──► event service
\`\`\`

The frontends only know the BFF's HTTP API. Backend URLs, keys, protocols and response quirks stay on the server.`,
    decisions: `- **Route Handlers in the same Next.js app,** so the BFF uses the same language and deploy as the frontend it serves.
- Shape responses for the UI. The BFF decides what the screen gets. Fields the UI doesn't use never reach the browser.
- Config per partner, not code per partner. Partner differences live in config merged by the BFF.
- gRPC behind HTTP. The browser sends plain JSON. The BFF owns the protobuf contract.`,
    tradeoffs: `- **BFF in Next.js vs a separate service:** one deploy and one language, but BFF traffic and page traffic scale together.
- Filtering in the BFF vs fixing the backend: fast to ship and keeps old APIs untouched, but the mapping has to be updated when the backend changes.
- Extra hop: a BFF adds a network hop and another thing to monitor. Smaller responses and server-side calls offset it.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
