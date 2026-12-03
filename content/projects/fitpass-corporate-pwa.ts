import type { Project } from "@/content/types"

export const fitpassCorporatePwa: Project = {
  id: "project-fitpass-corporate-pwa",
  slug: "fitpass-corporate-pwa",
  contentType: "project",
  title: "Partner Studio",
  aka: "Partners Studio",
  summary:
    "The FITPASS app that corporate and insurance partners open inside their own apps: gym bookings, QR check-in, doctor consultations, health checkups, face-scan health reports and membership upgrades. Built server-first on Next.js 16, with login and partner identity handled only on the server.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Architecture"],
  tags: ["Next.js 16", "Server Components", "Server Actions", "Auth.js", "WebView", "BFF"],
  stack: [
    "Next.js 16 App Router",
    "React 19",
    "Server Components and Server Actions",
    "Auth.js",
    "TanStack Query",
    "Zustand",
    "Tailwind CSS 4",
    "TensorFlow.js and MediaPipe (face checks)",
    "Docker",
  ],
  featured: true,
  visual: { kind: "icon", icon: "smartphone" },
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "Corporate and insurance partners give FITPASS to their employees and customers. Those users shouldn't have to install another app, so FITPASS runs as a web app inside each partner's own app (WebView) or browser. The user arrives already signed in from the partner's app, and the experience is scoped to that partner.",
    challenge: `- One codebase serves 20+ partners, each with its own branding and features, inside WebViews on old Android and iOS devices.
- The app covers a lot: fitness bookings, healthcare, face-based checks and payments.
- It deals with user identity, partner identity and payments, so nothing sensitive can live in the browser, and no user may act as another user or another partner.`,
    contribution: `I designed the architecture and built the app.

**Features**

- Fitness: studio search, studio details and reviews, workout schedule, bookings, favourite studios, QR check-in and "Show your pass".
- Healthcare: doctor consultations (specialities, doctors, reviews, slot booking) and health checkups (plans, providers, address with location search, slot booking), plus a health record, health quizzes and a health risk assessment.
- Identity and health checks: in-browser face [liveness verification](/projects/liveness-verification) with QR check-in, and a face-scan health report with vitals and focus areas.
- Membership upgrade: plans, order, goodies, checkout with coupons and payment, with order details, invoices and payment history.
- Profile: edit profile, email and mobile change with OTP, delivery addresses.

Nutrition coaching is a separate module: see [FitFeast](/projects/fitfeast-webview).

**How it is built**

- Server-first: pages render on the server and read their data there, so the browser gets finished HTML and very few API calls are visible on the client.
- Login and identity stay on the server: the partner's app hands the user over, the server signs them in, and the session can't be read or changed by client code.
- Every page and every action checks the session and the user's partner on the server, so a user can only ever see their own partner's pages.
- Clear split for data: Server Components for reads on page load, Server Actions for writes (validated on the server), and a small, locked-down API layer for things like search and "load more".
- Safe shared state: a per-request store, so one user's data can never leak into another user's page on the server.
- Friendly errors: business rules from the backend show up as clear, shared screens instead of broken pages.
- WebView-first UI: layouts that handle notches, on-screen keyboards and old Android and iOS browsers, with motion that respects reduced-motion settings.
- Production ready: containerised, one build for every environment, and a written security review with an owner for each issue.`,
    architecture: `\`\`\`text
Partner app (WebView) ──► sign-in handled on the server ──► secure session

Request ──► session + partner check (server)
   ├─ Server Components ──► backend      reads on page load
   ├─ Server Actions ─────► backend      writes, validated on the server
   └─ client fetches ─────► small, allow-listed API layer ──► backend
\`\`\``,
    decisions: `- **Secrets and identity only on the server.** Tokens and partner identity never reach the browser or come from it.
- No "encryption" in the browser. A key shipped to the browser can be read by anyone, so real protection lives on the server.
- One backend call per need, so pages stay fast on slow networks.
- Shared screens, per-partner rules. All partners use the same screens. The partner in the session decides branding and what the user can see.
- JavaScript over TypeScript, by team choice. TypeScript can come back file by file later.`,
    tradeoffs: `- **Server-first vs client-only SPA:** server rendering is faster to first content and keeps secrets off the device, but needs a running server for every page and works less well offline.
- Web app in a WebView vs native app: one web codebase that updates instantly inside every partner app, but less access to device features.
- Server Actions for writes: less hand-written API code, but they are still public endpoints, so each one checks the session and validates input.`,
    limitations: "Screens are being moved onto this architecture one by one.",
    impact: "Used by 20+ corporate and insurance partners.",
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
