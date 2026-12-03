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
    "Agora Chat SDK (agora-chat)",
    "Agora RTC (agora-rtc-sdk-ng, agora-rtc-react)",
    "hls.js",
    "MediaRecorder / getUserMedia",
    "Freshchat",
  ],
  featured: true,
  visual: { kind: "icon", icon: "message-circle" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "FitFeast members get a personal dietitian. They log meals, follow a meal plan, chat with the dietitian and get on calls, all inside the FITPASS and partner apps through a WebView, without installing anything new.",
    challenge: `- Real-time chat and calls in a WebView: the connection has to survive tokens expiring, the app going to the background and flaky mobile networks.
- The chat is more than text: images, files, voice notes, videos and rich cards (meal plan updates, product cards, coach details, scheduled calls) all arrive as messages.
- Calls and chat have to share one timeline, so a call can start from the chat and show up back in it.`,
    contribution: `I built the FitFeast web module and its Agora chat and calling integration.

**Screens**

- FitFeast home: day selector, meals for the day, calories and nutrients, meal logging, a short health questionnaire and a profile sheet.
- Food details with nutrient values, and food search with search history.
- Call scheduling with the dietitian, call history and a rating screen after each call.
- A support chat, and the Agora chat app with the user's dietitian, including voice and video calls.
- Mobile number verification by OTP before chat, and profile updates from a bottom sheet.

**Agora Chat**

- Session: the app opens one Agora connection per session with a token from the backend, and skips duplicate logins.
- Token lifecycle: the token is renewed before it expires, and if it does expire the app logs in again with a fresh one, so long sessions in the WebView don't drop.
- History: messages load page by page as the user scrolls up.
- Rich messages: custom message types are rendered as cards, such as meal plan updates, product cards, coach details and scheduled calls, plus call events in the timeline.
- Media: images, files, voice notes recorded in the browser, camera captures and videos. Files upload straight to cloud storage and videos stream with HLS.
- Presence: the user can see when the dietitian is available, which the call flow uses.

**Agora RTC (voice and video calls)**

- Voice and video calls start from the chat, with tokens from the backend.
- Incoming calls arrive as chat messages, so the same code path handles calls in both directions.
- In-call controls: mute, camera on/off and device selection, plus join, leave and remote-user handling.
- Only real people are shown as participants in a call.
- Scheduled-call banner in the chat, call history and post-call rating.`,
    architecture: `\`\`\`text
FITPASS / partner app (WebView)
   │
   ├─ FitFeast screens   meals · food search · call schedule · history · rating
   │        └──► FITPASS APIs
   │
   └─ Chat app
            │  token from backend
            ▼
       Agora Chat ──► text · custom cards · media (cloud storage, HLS)
            │          token renew / re-login · presence
            │
            └─ call message ──► Agora RTC (voice / video)
\`\`\``,
    decisions: `- **Agora for chat and calls together.** One vendor for messaging, presence and RTC, so a call can start from a chat message and land back in the same timeline.
- Tokens always from the backend. The app never builds Agora tokens itself, and renews or logs in again when Agora says a token is expiring.
- Custom messages for business events. Meal plan updates, products and scheduled calls are typed messages rendered as cards, not plain text, so the chat stays the dietitian's main channel.
- Media off the chat server. Files go to cloud storage, and the chat message carries only the link.`,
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
