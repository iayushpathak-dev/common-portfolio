import type { Project } from "@/content/types"

export const fitpassCorporatePwa: Project = {
  id: "project-fitpass-corporate-pwa",
  slug: "fitpass-corporate-pwa",
  contentType: "project",
  title: "Partner Studio",
  aka: "Partners Studio",
  summary:
    "The FITPASS app that corporate and insurance partners open inside their own apps: gym bookings, QR check-in, doctor consultations, health checkups, face-scan health reports and membership upgrades. Built on a server-first Next.js 16 architecture with server-only login, Server Actions and a locked-down BFF.",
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
    "Auth.js v5",
    "TanStack Query",
    "Zustand",
    "Tailwind CSS 4",
    "TensorFlow.js and MediaPipe (face checks)",
    "Docker",
  ],
  featured: true,
  visual: { kind: "icon", icon: "smartphone" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "Corporate and insurance partners give FITPASS to their employees and customers. Those users shouldn't have to install another app, so FITPASS runs as a web app inside each partner's own app (WebView) or browser. A signed link from the partner logs the user in, and the experience is scoped to that partner.",
    challenge: `- One codebase serves 20+ partners, each with its own entry route, branding and features, inside WebViews on old Android and iOS devices.
- The app covers a lot: fitness bookings, healthcare, face-based checks and payments.
- It handles logins, partner identity and payments, so nothing sensitive can live in the browser, and no user may act as another user or another partner.`,
    contribution: `I designed the architecture and built the app.

**Features**

- Fitness: studio search, studio details and reviews, workout schedule, bookings, favourite studios, QR check-in and "Show your pass".
- Healthcare (Fitheal): doctor consultation (specialities, doctors, reviews, slot booking, my consultations) and health checkups (plans, providers, address with location search, slot booking, bookings), plus an electronic health record, health quizzes and an HRA.
- Identity and health checks: in-browser face [liveness verification](/projects/liveness-verification) with QR check-in, camera permission and device-eligibility screens, and a face-scan health report with vitals and priority focus areas.
- Membership upgrade: plans → order → complimentary goodies → checkout with coupons → payment, with order details, invoices, payment history and my orders.
- Profile: edit profile, email and mobile change with OTP, delivery addresses.

Nutrition coaching (FitFeast chat and calls on Agora) is a separate module: see [FitFeast WebView](/projects/fitfeast-webview).

**Architecture**

- Server-only login: the partner's link is handled on the server with Auth.js v5, and the user's session lives in an encrypted, httpOnly cookie, so tokens and partner details never reach client code.
- Session checks everywhere: logged-out users are sent to a "not authorized" page, every page and Server Action checks the session again, and users can only reach pages for their own partner.
- Three ways to reach the backend, each with one job:
  - Reads on page open come from Server Components, so no API call shows up in the browser.
  - Writes are Server Actions that check the session and validate every input before calling the backend.
  - Reads after the page opens (load more, search, filters) use TanStack Query through the app's own BFF.
- Locked-down BFF: the browser can only call the services it is meant to call, with the params it is meant to send. Partner details are added on the server from the session, never taken from the request.
- Safe state: Zustand through a per-request store provider, so one user's data can't leak to another on the server. Flow state lives in httpOnly cookies, not localStorage.
- Clear error screens: rules the backend enforces are shown as friendly screens, and HTML from the backend is sanitised before it is shown.
- WebView-first UI: \`100dvh\` layouts, safe-area padding for notches, iOS keyboard handling, no rubber-band bounce, readable inputs, screen transitions that respect reduced motion, and support for older Android and iOS WebViews.
- Operations: a Docker image that runs as a non-root user and one image for every environment.`,
    architecture: `\`\`\`text
Partner app (WebView) ──signed link──► server-side login
                                         └─ Auth.js ──► encrypted httpOnly cookie

Request ──► session check
   ├─ Server Components ──► backend        reads on page open
   ├─ Server Actions ──► validate ──► backend   writes
   └─ TanStack Query ──► BFF (allowlist)   load more, search, filters
                              │
                 partner details added on the server from the session
                              ▼
                         backend APIs
\`\`\``,
    decisions: `- **Secrets and identity only on the server.** Tokens, partner details and user identity come from the encrypted session, never from the browser or request params.
- No client-side encryption. A key shipped in the JS bundle can be read by anyone. HTTPS protects the network, and anything that needs encrypting is done on the server.
- One backend call per need. Pages avoid repeat calls, and actions finish with a server redirect so the page isn't re-rendered with extra calls.
- Shared screens, per-partner behaviour. Partners share the same screens. The partner in the session decides branding, entry page and which pages are allowed.`,
    tradeoffs: `- **Server-first vs client-only SPA:** server rendering is faster to first content and keeps secrets off the device, but needs a running server and a session for every page, and works less well offline.
- Web app in a WebView vs native app: one web codebase that updates instantly inside every partner app, but less access to device APIs.
- Server Actions for writes: less hand-written API code, but they run one at a time per client and are still public endpoints, so each one checks the session and validates input.`,
    limitations: null,
    impact: "Used by 20+ corporate and insurance partners.",
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
