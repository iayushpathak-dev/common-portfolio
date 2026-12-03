import type { Project } from "@/content/types"

export const nativeAppWebviewIntegration: Project = {
  id: "project-native-app-webview-integration",
  slug: "native-app-webview-integration",
  contentType: "project",
  title: "Native Mobile App WebView Integration",
  summary:
    "About 30 screens of the FITPASS iOS and Android apps served from the web, so they can change without an app-store release. The app passes safe area, header and light/dark theme in the URL, and the pages adapt. Includes a face-scan health check built on a third-party vitals tool.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Integrations"],
  tags: ["WebView", "Mobile", "Next.js", "Safe area", "Dark mode", "Third-party integration"],
  stack: ["Next.js App Router", "React.js", "Tailwind CSS", "postMessage", "Third-party face scan"],
  visual: { kind: "icon", icon: "app-window" },
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "Some screens in the FITPASS mobile apps change often: policies, FAQs, referral and habit programmes, blogs, a yearly user wrap. Shipping a new app build to the App Store and Play Store for every change was slow, and users on old versions kept seeing old content.",
    challenge: `- The pages run inside native WebViews, so they have to look native: respect notches and home bars, show or hide their own header, and follow the app's light or dark theme.
- The same page can open in different apps and states, so layout can't be hard-coded.
- One screen embeds a third-party face-scan tool that needs the camera and returns health data.`,
    contribution: `I built these app screens on the web, inside the FITPASS website (about 30 screens):

- Driven by the app: the native app tells each page how to look (safe area on or off, header on or off, light or dark theme), and the page adapts. Nothing about the device is hard-coded.
- Per-route config: a config list sets, for each route, whether it handles the safe area and shows its own header, so a new screen is one entry.
- Native feel: fixed viewport without pinch zoom on app pages, safe-area padding where the app doesn't add it, and dark backgrounds when the app is in dark mode.
- Screens: about, blog (list, search, tags, details), terms and conditions, partner terms, privacy policy, fair use policy, restriction notice, safety steps, referral programme FAQ, habit-building FAQ with an earning roadmap, payment and the yearly **user wrap**.
- Update without a release: all of these change with a normal web deploy. The app always loads the latest version.

**Check Your Health Score (third-party integration)**

- This screen embeds a third-party face-scan tool that reads vital signs from the phone's camera, in an iframe.
- Flow: home → camera permission → face scan → wellness report (score gauge and vitals) → priority focus areas.
- The scan result comes back with \`postMessage\`. The page only accepts messages from the tool itself, saves the result through our backend, and shows the report.
- Light and dark theme from the app apply to this flow too.
- This screen was later moved into the Next.js 16 [Partner Studio](/projects/fitpass-corporate-pwa) app, with the result saved on the server.`,
    architecture: `\`\`\`text
FITPASS app (iOS / Android)
   └─ WebView ──► web screen (look set by the app)
                       │
                       ├─ per-screen config: safe area · header · theme
                       ├─ policies · FAQs · blog · referral · habits · user wrap
                       └─ health score
                             iframe: third-party face scan
                               └─ postMessage (checked) ──► our API ──► report
\`\`\``,
    decisions: `- **Web for screens that change often.** Content and simple flows ship with a web deploy instead of an app release.
- The app tells the page how to look. Safe area, header and theme come from the app, so one page works in every app version and mode.
- Config per route, not code per route. Safe-area and header behaviour live in one list.
- Third-party tool in an iframe. The vendor's scanner stays isolated. Only its result message crosses into our page, and only from its origin.`,
    tradeoffs: `- **WebView vs native screens:** instant updates and one codebase for iOS and Android, but slower first load and less access to device features than native.
- Settings passed from the app: simple and stateless, but every value must be validated.
- Embedding a vendor tool: fast to add a complex feature, but its look, uptime and data format depend on the vendor.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
