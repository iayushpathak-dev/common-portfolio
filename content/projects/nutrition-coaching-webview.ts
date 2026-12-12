import type { Project } from "@/content/types"

export const nutritionCoachingWebview: Project = {
  id: "project-nutrition-coaching-webview",
  slug: "nutrition-coaching-webview",
  contentType: "project",
  title: "Nutrition Coaching WebView with Chat and Calls",
  aka: "Dietitian chat and calls",
  summary:
    "A nutrition coaching module inside a mobile WebView: meal logging, food search, and real-time chat and voice/video calls with a personal dietitian using Agora.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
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
  updatedAt: "2026-12-12",
  sections: {
    problem: `Members of a nutrition programme get a personal dietitian. They needed to log meals, chat and call their dietitian from inside the app, without installing anything new.`,
    challenge: `Real-time chat and calls had to stay stable inside a WebView, through expiring tokens, the app going to the background and weak mobile networks. The chat also had to support images, files, voice notes and rich cards.`,
    contribution: `I built the web module and its chat and calling features.

- Built the meal logging, food search and call scheduling screens.
- Integrated Agora Chat for messaging, including media, voice notes and custom message cards.
- Integrated Agora RTC for voice and video calls that start from the chat.
- Handled token renewal and reconnection, so long sessions don't drop.`,
    architecture: null,
    decisions: `- **One vendor for chat and calls,** so calls and messages share one timeline.
- **Tokens always from the backend,** never created in the app.
- **Media stored outside the chat,** with only a link in the message.`,
    tradeoffs: `- Using an SDK like Agora saves a lot of work, but ties the feature to one vendor.
- A WebView gives one codebase for every app, but camera and microphone behaviour depend on the phone.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
