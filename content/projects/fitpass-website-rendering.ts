import type { Project } from "@/content/types"

export const fitpassWebsiteRendering: Project = {
  id: "project-fitpass-website-rendering",
  slug: "fitpass-website-rendering",
  contentType: "project",
  title: "FITPASS Website (Next.js App Router)",
  aka: "fitpass.co.in",
  summary:
    "The public fitpass.co.in website on the Next.js App Router: 200+ server-rendered routes with API-driven SEO, studio and city pages, membership and checkout flows, campaign landing pages, multi-channel analytics and a containerised deployment.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["Web App", "Performance"],
  tags: ["Next.js", "App Router", "SEO", "SSR", "Core Web Vitals", "Analytics", "Docker"],
  stack: [
    "Next.js 16 (App Router)",
    "React 19",
    "JavaScript",
    "Tailwind CSS",
    "Route Handlers",
    "Mapbox",
    "GA4 / GTM / Meta Pixel / Segment",
    "Docker",
  ],
  featured: true,
  visual: {
    kind: "browser",
    url: "fitpass.co.in",
    metrics: [
      { label: "LCP", value: "1.6s" },
      { label: "INP", value: "110ms" },
      { label: "CLS", value: "0" },
      { label: "SEO", value: "100" },
    ],
  },
  links: { live: "https://fitpass.co.in" },
  updatedAt: "2026-11-23",
  sections: {
    problem:
      "fitpass.co.in is the main acquisition channel for FITPASS: people find gyms and studios through search, compare plans and buy a membership. Thousands of studio, city and activity pages have to rank, load fast on mobile, and stay in sync with data that changes in the backend every day.",
    challenge:
      "One codebase serves very different audiences: SEO landing pages, a gym and studio directory, logged-in membership and checkout flows, co-branded partner and corporate pages, and paid-ads landing pages that marketing launches every few weeks. Each needs correct metadata, fast first paint and reliable conversion tracking, without exposing backend APIs or keys to the browser.",
    contribution: `I work on the website end to end, from page architecture to performance:

- Page structure: organised the site into separate sections for common pages, partner journeys and the shop, each with its own layout. The [B2B2C partner funnels](/projects/configurable-corporate-journeys) and [Fitshop](/projects/fitshop) are written up as separate projects.
- SEO from the API: studio, city, activity and blog pages build their metadata (title, description, canonical, Open Graph) from data the backend sends, and key pages ship structured data (JSON-LD) and sitemaps.
- Dynamic SEO pages: city pages and filtered studio listings are worked out from the URL, and redirects and not-found pages follow what the backend says.
- Performance: device-specific preloading of the main image, reserved space for hero banners so nothing shifts, optimised fonts, lazy-loaded sections below the fold and CDN image optimisation.
- Analytics: one tracking helper sends each event to several analytics tools, keeps campaign attribution through the funnel, and sends server-side conversion events with hashed user data.
- Integrations through the [BFF](/projects/backend-for-frontend): the browser talks only to the website's own server, which calls the backend and third-party services, so no keys or backend details reach the browser.
- Deployment: containerised the app as a standalone Next.js build.`,
    architecture: `\`\`\`text
Visitor ──► Next.js server
              │
              ├─ Server Components (SSR)
              │    metadata + page data ◄── backend APIs
              │
              ├─ BFF (Route Handlers)
              │    backend APIs · third-party services
              │
              └─ Client components
                   forms, maps, sliders, analytics
\`\`\``,
    decisions: `- **Server rendering for data-driven pages.** Studio, city and listing pages depend on location, the logged-in user and data that changes often, so they render on the server per request instead of being prebuilt.
- Metadata owned by the backend. Titles, descriptions and canonicals come from the API, so the SEO team can change them without a deploy.
- Indexing controlled by environment. Only production pages can be indexed.
- No backend URLs or keys in the browser. Client calls go through the website's own server, which adds credentials.
- Standalone output. The Docker image ships only what the server needs to run.`,
    tradeoffs: `- **SSR vs SSG/ISR:** per-request rendering is always fresh and can personalise, but every request costs server time. Static or incrementally regenerated pages are faster and cheaper, but need a revalidation strategy and can't depend on cookies.
- API-driven metadata: flexible for SEO teams, but a slow or failing API delays or degrades the page head, so fallbacks matter.
- A BFF in the same Next.js app: one deploy and one language, but page traffic and API traffic scale together.
- Several analytics tools at once: each team gets its tool, but every extra third-party script competes with page performance.`,
    limitations: null,
    impact: `Measured with PageSpeed Insights on the homepage (23 Nov 2026):

- Core Web Vitals: passed on both mobile and desktop for real users (Chrome UX Report, 28 days). LCP 1.6 s, INP 110 ms, CLS 0 on mobile. LCP 1.3 s, INP 69 ms, CLS 0 on desktop.
- Lighthouse: SEO 100, Best Practices 100, Accessibility 96 on both mobile and desktop.
- Zero layout shift in lab and field data, from the reserved hero aspect ratios.`,
    lessons: "Field data and lab scores can disagree: real users pass Core Web Vitals, while Lighthouse's throttled mobile run still points at JavaScript and third-party scripts as the next thing to cut.",
  },
  relatedArticles: [],
  todos: [],
}
