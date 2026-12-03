import type { Project } from "@/content/types"

export const backendForFrontend: Project = {
  id: "project-backend-for-frontend",
  slug: "backend-for-frontend",
  contentType: "project",
  title: "Backend-for-Frontend Architecture",
  aka: "BFF layer",
  summary:
    "A Backend-for-Frontend built with Next.js Route Handlers in the FITPASS website: one service map for 200+ backend endpoints, legacy responses trimmed and reshaped for the UI, per-partner UI config, third-party integrations behind the server, and gRPC event tracking.",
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
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "The FITPASS website and partner apps talk to many backends: older APIs, newer services, gRPC services and third-party APIs. Their responses were built for other clients, often carried more than the UI needed, and differed in shape from one API to the next.",
    challenge:
      "Browsers can't call gRPC, shouldn't see backend addresses or keys, and shouldn't have to deal with each API's quirks. Every corporate partner also needs its own UI behaviour from the same screens.",
    contribution: `I built the BFF layer in the website with Next.js Route Handlers:

- One service map: the browser asks for a service by name, and the server decides which backend to call and how. A map of 200+ entries means pages never need to know where their data comes from.
- Trimmed legacy responses: responses from the older APIs are filtered on the server, so the UI gets only the fields it uses instead of the full payload.
- Per-partner UI config: config for each corporate partner is merged on top of the API data, so the same screens show the right branding, steps and options for each partner.
- Third-party integrations: maps and location, bot protection, face scan and file uploads all go through the server. Keys stay on the server, and each response is **reshaped into our own format**, so the UI doesn't depend on any vendor.
- Event tracking over gRPC: website events are sent as plain JSON to the BFF, which turns them into gRPC calls to an event service.`,
    architecture: `\`\`\`text
Web / partner apps ──HTTP──► BFF (Next.js Route Handlers)
                               │
                               ├─ service map (200+)
                               │     ├─ right auth per user type
                               │     ├─ trim legacy responses
                               │     └─ merge per-partner UI config
                               │
                               ├─ third-party integrations (keys on server, reshaped responses)
                               │
                               └─ events ──gRPC──► event service
\`\`\`

The frontends only know the BFF. Backend addresses, keys, protocols and response quirks stay on the server.`,
    decisions: `- **Route Handlers in the same Next.js app,** so the BFF uses the same language and deploy as the frontend it serves.
- Shape responses for the UI. The BFF decides what the screen gets. Fields the UI doesn't use never reach the browser.
- Config per partner, not code per partner. Partner differences live in config merged by the BFF.
- gRPC behind HTTP. The browser sends plain JSON. The BFF owns the protobuf contract.`,
    tradeoffs: `- **BFF in Next.js vs a separate service:** one deploy and one language, but BFF traffic and page traffic scale together.
- Filtering in the BFF vs fixing the backend: fast to ship and keeps old APIs untouched, but the mapping has to be updated when the backend changes.
- Extra hop: a BFF adds a network hop and another thing to monitor. Smaller responses and server-side calls make up for it.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
