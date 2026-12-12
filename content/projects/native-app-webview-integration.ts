import type { Project } from "@/content/types"

export const nativeAppWebviewIntegration: Project = {
  id: "project-native-app-webview-integration",
  slug: "native-app-webview-integration",
  contentType: "project",
  title: "Native Mobile App WebView Integration",
  summary:
    "About 30 screens of a consumer iOS and Android app served from the web, so they can change without an app-store release. Pages adapt to the app's theme, header and safe area.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Integrations"],
  tags: ["WebView", "Mobile", "Next.js", "Safe area", "Dark mode", "Third-party integration"],
  stack: ["Next.js App Router", "React.js", "Tailwind CSS", "postMessage", "Third-party face-scan SDK"],
  visual: { kind: "icon", icon: "app-window" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Some app screens change often, like policies, FAQs and seasonal features. Shipping a new app build for each change was slow, and users on old versions saw old content.`,
    challenge: `The pages had to look native inside the app: handle notches, follow light or dark mode and show or hide their own header.`,
    contribution: `I built these screens on the web.

- Made each page adapt to settings passed by the app, like theme, header and safe area.
- Kept per-screen settings in one config list, so adding a screen is simple.
- Integrated a third-party face-scan health check inside an iframe, accepting results only from the vendor.
- All screens update with a normal web deploy.`,
    architecture: null,
    decisions: `- **Web for screens that change often,** native for the rest.
- **Let the app tell the page how to look,** so one page works everywhere.
- **Isolate third-party tools in an iframe.**`,
    tradeoffs: `- WebView screens update instantly for every user, but load a bit slower than native screens.
- Embedding a vendor tool is quick, but its look and uptime depend on the vendor.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
