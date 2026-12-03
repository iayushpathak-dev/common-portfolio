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
  stack: ["React 19", "Vite", "React Router 7", "Tailwind CSS", "MUI date picker"],
  visual: { kind: "icon", icon: "shield" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "ABHA (Ayushman Bharat Health Account) is a 14-digit health ID issued under India's Ayushman Bharat Digital Mission. With an ABHA number and an ABHA address (a handle like name@abdm), people can link their health records and share them with doctors and insurers with their consent. FITPASS wanted its members to create their ABHA without leaving the app.",
    challenge: `- The flow handles Aadhaar numbers and government OTPs, so nothing sensitive can be exposed in the browser.
- ABDM enrolment is a chain of steps (Aadhaar OTP, then enrolment, then an ABHA address), and each step needs the transaction details from the one before.
- It runs in the app's WebView, so it has to log the user in from the app and fit the app's screen (safe area, hidden nav).`,
    contribution: `I built the ABHA web app that the FITPASS app opens in a WebView. The flow:

- Entry from the app: the user is signed in from the app and, if they already have an ABHA, goes straight to their card.
- About ABHA: a screen that explains what ABHA is and why to create one.
- Aadhaar step: the Aadhaar number in four 4-digit boxes that move focus on their own, and a consent checkbox, then the Aadhaar OTP is sent.
- OTP step: a 6-digit OTP that submits on its own when complete, a masked Aadhaar number and the option to change the mobile number.
- ABHA address: mobile verification by OTP if needed, then suggested ABHA addresses or a custom one.
- ABHA card: the user's card at the end of the flow.

How it works:

- Enrolment chain: each ABDM step needs details from the step before it, and the flow carries them forward through the whole chain.
- ABHA address rules: a custom address is checked against ABDM's rules before it is sent, so users see errors instantly.
- No direct calls from the browser: every request goes through our own server, so the browser never talks to ABDM or our backend directly.
- Fits the app: header colour and spacing follow the safe area the app passes in, and the app can hide the nav.`,
    architecture: `\`\`\`text
FITPASS app ──WebView──► sign in from the app
                              │ has ABHA?
                 ┌────────────┴────────────┐
              no ABHA                   has ABHA
                 ▼                          ▼
   about ABHA → Aadhaar + consent        ABHA card
                 ▼
          OTP ──► enrol by Aadhaar
                 ▼
          verify mobile ──► choose ABHA address
                 ▼
          ABHA card

Every call: browser ──► our server ──► backend ──► ABDM
\`\`\``,
    decisions: `- **A separate small app** for ABHA, opened in a WebView, so the government flow can change without touching the main app.
- Our backend talks to ABDM, not the browser.
- Check before sending. Aadhaar length, OTP length and ABHA address rules are checked on the client, so users get errors instantly instead of after a failed ABDM call.
- Skip what's done. Users who already have an ABHA land on their card.`,
    tradeoffs: `- **WebView vs native:** one web flow for iOS and Android that updates without a release, but it depends on the WebView for keyboard and layout behaviour.
- Client-side checks: instant feedback for users, but the server must still validate everything.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
