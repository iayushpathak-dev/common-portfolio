import type { Project } from "@/content/types"

export const abdmAbhaIntegration: Project = {
  id: "project-abdm-abha-integration",
  slug: "abdm-abha-integration",
  contentType: "project",
  title: "ABHA Health ID Creation (ABDM)",
  aka: "ABDM integration",
  summary:
    "A web flow inside the FITPASS app where users create their ABHA, India's government health ID under the Ayushman Bharat Digital Mission (ABDM): Aadhaar OTP, mobile verification, choosing an ABHA address and viewing the ABHA card.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Integrations"],
  tags: ["ABDM", "ABHA", "Government integration", "Aadhaar OTP", "WebView", "React.js"],
  stack: ["React 19", "Vite", "React Router 7", "Tailwind CSS"],
  visual: { kind: "icon", icon: "shield" },
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "ABHA (Ayushman Bharat Health Account) is a 14-digit health ID issued under India's Ayushman Bharat Digital Mission. With an ABHA number and an ABHA address (a handle like name@abdm), people can link their health records and share them with doctors and insurers with their consent. FITPASS wanted its members to create their ABHA without leaving the app.",
    challenge: `- The flow handles Aadhaar numbers and government OTPs, so nothing sensitive can be exposed in the browser.
- ABDM enrolment is a chain of steps (Aadhaar OTP, then enrolment, then an ABHA address), and each step needs the transaction details from the one before.
- It runs in the app's WebView, so it has to log the user in from the app and fit the app's screen (safe area, hidden nav).`,
    contribution: `I built the ABHA web app that the FITPASS app opens in a WebView:

- Smart entry: the user arrives already signed in from the app. If they already have an ABHA, they go straight to their card.
- Intro screen: explains what ABHA is and why to create one.
- Aadhaar step: the Aadhaar number in four 4-digit boxes that move on their own, plus a consent checkbox, then the Aadhaar OTP.
- OTP step: a 6-digit OTP that submits on its own when complete, a masked Aadhaar number and an option to change the mobile number.
- ABHA address: mobile verification by OTP if needed, then suggested ABHA addresses or a custom one, checked against ABDM's rules before it is sent.
- ABHA card: the finished card, shown inside the app.

How it works:

- Enrolment chain: each ABDM step depends on the one before, so the flow carries that context forward safely from step to step.
- Instant feedback: Aadhaar length, OTP length and ABHA address rules are checked as the user types, so mistakes show up right away instead of after a failed call.
- Our backend talks to ABDM: the browser never calls ABDM directly.
- Fits the app: spacing and header follow the app's safe area, and navigation can be hidden when the app shows its own.`,
    architecture: `\`\`\`text
FITPASS app ──WebView──► entry (already signed in)
                              │ has ABHA?
                 ┌────────────┴────────────┐
              no ABHA                   has ABHA
                 ▼                          ▼
        intro ──► Aadhaar + consent    ABHA card
                 ▼
          Aadhaar OTP ──► enrolment
                 ▼
          mobile OTP ──► ABHA address ──► ABHA card

browser ──► our backend ──► ABDM
\`\`\``,
    decisions: `- **A separate small app** for ABHA, opened in a WebView, so the government flow can change without touching the main app.
- Our backend talks to ABDM, not the browser.
- Check before sending, so users get errors instantly instead of after a failed government API call.
- Skip what's done. Users who already have an ABHA land on their card.`,
    tradeoffs: `- **WebView vs native:** one web flow for iOS and Android that updates without a release, but it depends on the WebView for keyboard and layout behaviour.
- A chain of government API steps: each step can fail or time out, so every screen needs a clear way to retry or go back.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
