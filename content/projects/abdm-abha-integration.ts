import type { Project } from "@/content/types"

export const abdmAbhaIntegration: Project = {
  id: "project-abdm-abha-integration",
  slug: "abdm-abha-integration",
  contentType: "project",
  title: "ABHA Health ID Creation (ABDM)",
  aka: "ABDM integration",
  summary:
    "A web flow inside a mobile app where users create their ABHA, India's government health ID under the Ayushman Bharat Digital Mission (ABDM).",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Integrations"],
  tags: ["ABDM", "ABHA", "Government integration", "Aadhaar OTP", "WebView", "React.js"],
  stack: ["React 19", "Vite", "React Router 7", "Tailwind CSS", "MUI date picker"],
  visual: { kind: "icon", icon: "shield" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `ABHA is a health ID that lets people link and share their health records with consent. The goal was to let users create one without leaving the app.`,
    challenge: `The flow handles Aadhaar numbers and government OTPs, so security was key. It is also a chain of steps where each step depends on the one before.`,
    contribution: `I built the ABHA web app that the mobile app opens in a WebView.

- Built a simple step-by-step flow: Aadhaar verification, mobile verification, choosing an ABHA address and viewing the ABHA card.
- Added instant input checks so users see mistakes right away.
- Sent every request through our own server, so the browser never talks to government services directly.
- Made the screens fit the native app's layout.`,
    architecture: null,
    decisions: `- **A small, separate app** so the government flow can change without touching the main app.
- **Server-side calls only** for anything sensitive.`,
    tradeoffs: `- A WebView gives one flow for iOS and Android that updates without a release, but depends on WebView behaviour.
- Client-side checks help users, but the server still has to validate everything.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
