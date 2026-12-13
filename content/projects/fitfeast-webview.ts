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
    "Agora Chat",
    "Agora RTC",
    "HLS video",
    "Freshchat",
  ],
  featured: true,
  visual: { kind: "icon", icon: "message-circle" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "FitFeast members get a personal dietitian. They log meals, follow a meal plan, chat with the dietitian and get on calls, all inside the FITPASS and partner apps through a WebView, without installing anything new.",
    challenge: `- Real-time chat and calls in a WebView: the connection has to survive long sessions, the app going to the background and flaky mobile networks.
- The chat is more than text: images, files, voice notes, videos and rich cards (meal plan updates, product cards, coach details, scheduled calls) all arrive as messages.
- Calls and chat have to share one timeline, so a call can start from the chat and show up back in it.`,
    contribution: `I built the FitFeast web module and its Agora chat and calling integration.

**Screens**

- FitFeast home: day selector, meals for the day, calories and nutrients, meal logging, a short health questionnaire and a profile sheet.
- Food details with nutrient values, and food search with search history.
- Call scheduling with the dietitian, call history and a rating screen after each call.
- A support chat, and the Agora chat app with the user's dietitian, including voice and video calls.
- Mobile number verification by OTP before chat, and profile updates from a bottom sheet.

**Chat with the dietitian (Agora Chat)**

- Stays connected through long sessions and app switches inside the WebView.
- Older messages load as the user scrolls up.
- Rich messages: meal plan updates, product cards, coach details and scheduled calls show up as cards in the chat.
- Media: images, files, voice notes, camera photos and videos.
- The user can see when the dietitian is available.

**Voice and video calls (Agora RTC)**

- Calls start from the chat, and incoming calls show up in the chat too.
- In-call controls: mute, camera on/off and device selection.
- A scheduled-call banner in the chat, call history and a rating after each call.`,
    architecture: `\`\`\`text
FITPASS / partner app (WebView)
   │
   ├─ FitFeast screens   meals · food search · call schedule · history · rating
   │        └──► FITPASS APIs
   │
   └─ Chat app
            ▼
       Agora Chat ──► text · cards · images · files · voice notes · video
            │          dietitian availability
            │
            └─ call message ──► Agora RTC (voice / video)
\`\`\``,
    decisions: `- **Agora for chat and calls together.** One vendor for messaging, presence and calls, so a call can start from a chat message and show up in the same timeline.
- Business events as cards. Meal plan updates, products and scheduled calls show up as cards, not plain text, so the chat stays the dietitian's main channel.`,
    tradeoffs: `- **Agora vs building on WebSockets and WebRTC directly:** Agora handles delivery, presence and media servers, but ties the feature to one vendor.
- WebView vs native screens: one web codebase for the FITPASS app and every partner app, but camera, microphone and background behaviour depend on each WebView.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
