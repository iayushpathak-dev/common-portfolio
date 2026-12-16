import type { Project } from "@/content/types"

export const backendForFrontend: Project = {
  id: "project-backend-for-frontend",
  slug: "backend-for-frontend",
  contentType: "project",
  title: "Backend-for-Frontend Architecture",
  aka: "BFF layer",
  summary:
    "A Backend-for-Frontend (BFF) layer built with Next.js Route Handlers. It gives the website one clean API, hides backend details from the browser and shapes data for the UI.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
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
  updatedAt: "2026-12-12",
  sections: {
    problem: `The website and partner apps needed data from many different backends, old and new. Each one returned data in its own shape, often with much more than the UI needed.`,
    challenge: `The browser shouldn't see backend URLs or keys, shouldn't deal with every API's quirks, and some services used protocols browsers can't call directly.`,
    contribution: `I built the BFF layer inside the Next.js app.

- Gave the frontend one simple API instead of many backends.
- Trimmed and reshaped responses so the UI gets only what it needs.
- Wrapped third-party services so their keys stay on the server and the UI doesn't depend on any vendor's format.
- Forwarded tracking events to a gRPC service, so the browser only sends plain JSON.`,
    architecture: null,
    decisions: `- **Same app, same language.** Building the BFF in Next.js meant one codebase and one deploy.
- **Shape data for the screen.** The BFF decides what the UI receives.
- **Configuration over custom code** for differences between partners.`,
    tradeoffs: `- A BFF inside the Next.js app is simple to run, but page traffic and API traffic grow together.
- It adds one more network hop, which smaller responses help make up for.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
