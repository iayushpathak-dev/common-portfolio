import type { Project } from "@/content/types"

export const fitpassCorporatePwa: Project = {
  id: "project-fitpass-corporate-pwa",
  slug: "fitpass-corporate-pwa",
  contentType: "project",
  title: "Partner Studio",
  aka: "Partners Studio",
  summary:
    "The FITPASS app that corporate and insurance partners open inside their own apps: gym bookings, QR check-in, doctor consultations, health checkups, face-scan health reports and membership upgrades. Built on Next.js 16 with a server-first setup.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Architecture"],
  tags: ["Next.js 16", "Server Components", "Server Actions", "WebView", "BFF"],
  stack: [
    "Next.js 16 App Router",
    "React 19",
    "Server Components and Server Actions",
    "TanStack Query",
    "Zustand",
    "Tailwind CSS 4",
    "TensorFlow.js and MediaPipe (face checks)",
  ],
  featured: true,
  visual: { kind: "icon", icon: "smartphone" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "Corporate and insurance partners give FITPASS to their employees and customers. Those users shouldn't have to install another app, so FITPASS runs as a web app inside each partner's own app (WebView) or browser. A signed link from the partner logs the user in, and the experience is scoped to that partner.",
    challenge: `- One codebase serves 20+ partners, each with its own entry point, branding and features, inside WebViews on old Android and iOS devices.
- The app covers a lot: fitness bookings, healthcare, face checks and payments.
- It deals with logins, health data and payments, so security had to be part of the design, not added later.`,
    contribution: `I designed the architecture and built the app.

**Features**

- Fitness: studio search, studio details and reviews, workout schedule, bookings, favourite studios, QR check-in and "Show your pass".
- Healthcare (Fitheal): doctor consultation (specialities, doctors, reviews, slot booking, my consultations) and health checkups (plans, providers, address with location search, slot booking, bookings), plus an electronic health record, health quizzes and an HRA.
- Identity and health checks: in-browser face [liveness verification](/projects/liveness-verification) with QR check-in, camera permission and device-eligibility screens, and a face-scan health report with vitals and priority focus areas.
- Membership upgrade: plans → order → complimentary goodies → checkout with coupons → payment, with order details, invoices, payment history and my orders.
- Profile: edit profile, email and mobile change with OTP, delivery addresses.

Nutrition coaching (FitFeast chat and calls on Agora) is a separate module: see [FitFeast WebView](/projects/fitfeast-webview).

**Architecture**

- Server first: pages load their data on the server, so the browser gets ready HTML and sensitive details stay on the server.
- Sign-in on the server: the partner's link signs the user in, and each user only sees their own partner's pages.
- A clear path for each kind of call: page loads, user actions and in-page updates (search, filters, load more) each go through the server in their own way.
- A BFF in front of the backend, so the browser never talks to backend services directly.
- WebView-first UI: layouts that fit notches and home bars, good keyboard handling on iOS, and support for older Android and iOS WebViews.`,
    architecture: `\`\`\`text
Partner app (WebView) ──link──► sign-in on the server
                                    ▼
                             Next.js server
                  ├─ pages rendered on the server
                  ├─ user actions handled on the server
                  └─ BFF for in-page updates
                                    ▼
                              backend APIs
\`\`\``,
    decisions: `- **Sensitive data stays on the server.** User identity and partner details are never taken from the browser.
- No encryption in the browser. A key shipped in the JavaScript bundle can be read by anyone, so anything that needs protecting is handled on the server.
- Shared screens, per-partner behaviour. Every partner uses the same screens, and the partner decides branding and which features are on.`,
    tradeoffs: `- **Server-first vs client-only SPA:** server rendering shows content sooner and keeps sensitive data off the device, but needs a running server for every page and works less well offline.
- Web app in a WebView vs native app: one web codebase that updates instantly inside every partner app, but less access to device APIs.
- Server Actions for writes: less hand-written API code, but each one is still a public endpoint and has to be treated like one.`,
    limitations: null,
    impact: "Used by 20+ corporate and insurance partners.",
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
