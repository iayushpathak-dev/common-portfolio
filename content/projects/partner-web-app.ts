import type { Project } from "@/content/types"

export const partnerWebApp: Project = {
  id: "project-partner-web-app",
  slug: "partner-web-app",
  contentType: "project",
  title: "Partner Web App",
  aka: "Fitness and health app for partners",
  summary:
    "A fitness and health web app that corporate and insurance partners open inside their own mobile apps. Users can book workouts, check in at gyms, consult doctors and upgrade their plan without installing anything new.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Architecture"],
  tags: ["Next.js 16", "Server Components", "Server Actions", "Auth.js", "WebView", "BFF"],
  stack: [
    "Next.js 16 App Router",
    "React 19",
    "Server Components and Server Actions",
    "Auth.js v5",
    "TanStack Query",
    "Zustand",
    "Tailwind CSS 4",
    "TensorFlow.js and MediaPipe (face checks)",
    "Docker",
  ],
  featured: true,
  visual: { kind: "icon", icon: "smartphone" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Partners wanted to offer fitness and health benefits to their employees and customers without asking them to download another app. The answer was a web app that opens inside each partner's own app.`,
    challenge: `One codebase had to serve 20+ partners, each with its own branding and features, and work well on old Android and iOS phones. It also handles logins and payments, so security mattered a lot.`,
    contribution: `I designed the architecture and built the app.

- Built the main user features: workout booking, gym check-in, doctor consultations, health checkups and plan upgrades.
- Moved the app to a server-first Next.js setup, so pages load faster and sensitive data stays on the server.
- Made every partner look and behave differently from the same set of screens, using configuration instead of separate code.
- Tuned the UI to feel native inside mobile WebViews.`,
    architecture: null,
    decisions: `- **Keep secrets on the server.** Login tokens and partner details never reach the browser.
- **One codebase, many partners.** Partner differences are driven by configuration, not copied code.
- **Server rendering first.** Most data is loaded on the server, which makes pages faster and simpler.`,
    tradeoffs: `- A web app inside a WebView updates instantly for every partner, but has less access to phone features than a native app.
- Server rendering is fast and secure, but needs a running server for every page.`,
    limitations: null,
    impact: `Used by 20+ corporate and insurance partners.`,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
