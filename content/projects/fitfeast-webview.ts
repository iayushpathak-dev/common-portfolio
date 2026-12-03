import type { Project } from "@/content/types"

export const fitfeastWebview: Project = {
  id: "project-fitfeast-webview",
  slug: "fitfeast-webview",
  contentType: "project",
  title: "FitFeast WebView with Agora Chat and Calls",
  aka: "FitFeast",
  summary:
    "FITPASS's nutrition coaching inside a WebView: meal logging and food search, plus a full chat app with the user's dietitian on Agora Chat (text, images, files, voice notes, video, rich cards) and voice/video calls on Agora RTC, with scheduled calls, call history and ratings.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Integrations"],
  tags: ["Agora Chat", "Agora RTC", "WebView", "Real-time", "Video calls", "React.js"],
  stack: [
    "React 19 + TypeScript",
    "Agora Chat SDK",
    "Agora RTC",
    "HLS video",
    "Direct-to-cloud uploads",
    "MediaRecorder / getUserMedia",
  ],
  featured: true,
  visual: { kind: "icon", icon: "message-circle" },
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "FitFeast members get a personal dietitian. They log meals, follow a meal plan, chat with the dietitian and get on calls, all inside the FITPASS and partner apps through a WebView, without installing anything new.",
    challenge: `- Real-time chat and calls in a WebView: the connection has to survive sessions expiring, the app going to the background and flaky mobile networks.
- The chat is more than text: images, files, voice notes, videos and rich cards (meal plan updates, product cards, coach details, scheduled calls) all arrive as messages.
- Calls can include automated helpers like recording and transcription. Users should only ever see the real people on the call.`,
    contribution: `I built the FitFeast web module and its Agora chat and calling integration.

**Nutrition features**

- FitFeast home: a day selector, meals for the day, calories and nutrients, meal logging and a short health questionnaire.
- Food search with history, and food details with nutrient values.
- Dietitian calls: schedule or cancel a call, see past and upcoming calls, and rate the dietitian afterwards.
- Mobile number verification by OTP before chat, profile updates and a support chat.

**Agora Chat**

- Session handling: one chat connection per session, with duplicate logins skipped.
- Long sessions don't drop: the chat session is renewed before it expires, and if it does expire, the app reconnects on its own.
- History: older messages load page by page as the user scrolls up.
- Rich messages: custom message types render as cards: meal plan updated, products, coach assigned, coach details, call scheduled and notifications, plus call events in the timeline.
- Media: images, files, voice notes recorded in the browser, camera captures and videos. Files upload straight to cloud storage and videos stream in the browser.
- Presence: the user can see whether the dietitian is online.

**Agora RTC (voice and video calls)**

- Voice and video calls start from the chat, and incoming calls arrive through the chat too, so both directions use the same code.
- In-call controls: mute, camera on or off and device selection, plus join, leave and remote-user handling.
- Only real people are shown on a call, even when automated helpers join it.
- Scheduled-call banner in the chat, call history and post-call rating.

I also wrote internal documentation for the chat and calling integration, which made debugging session issues much faster.`,
    architecture: `\`\`\`text
FITPASS / partner app (WebView)
   │
   ├─ Nutrition screens: meals · food search · call schedule · history · rating
   │        └──► FITPASS APIs
   │
   └─ Chat app
            │  session from the backend
            ▼
       Agora Chat ──► text · rich cards · media
            │          auto renew / reconnect · presence
            │
            └─ call message ──► Agora RTC (voice / video)
\`\`\``,
    decisions: `- **Agora for chat and calls together.** One vendor for messaging, presence and calls, so a call can start from a chat message and land back in the same timeline.
- Sessions always come from the backend. The app never creates its own credentials.
- Custom messages for business events. Meal plan updates, products and scheduled calls are typed messages shown as cards, not plain text, so the chat stays the dietitian's main channel.
- Media off the chat server. Files go to cloud storage and the chat message carries only the link.`,
    tradeoffs: `- **Agora SDK vs building on WebSockets/WebRTC directly:** Agora handles delivery, presence and media servers, but ties the feature to a vendor and its token model.
- WebView vs native screens: one web codebase for the FITPASS app and every partner app, but camera, microphone and background behaviour depend on each WebView.
- Client-side history paging: fast and simple, but long conversations need careful scroll handling to keep the user's position.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
