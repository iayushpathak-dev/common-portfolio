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
    "gRPC",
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
  updatedAt: "2026-12-03",
  sections: {
    problem:
      "fitpass.co.in is the main acquisition channel for FITPASS: people find gyms and studios through search, compare plans and buy a membership. Thousands of studio, city and activity pages have to rank, load fast on mobile, and stay in sync with data that changes in the backend every day.",
    challenge:
      "One codebase serves very different audiences: SEO landing pages, a gym and studio directory, logged-in membership and checkout flows, co-branded partner and corporate pages, and paid-ads landing pages that marketing launches every few weeks. Each needs correct metadata, fast first paint and reliable conversion tracking, without exposing backend APIs or keys to the browser.",
    contribution: `I work on the website end to end, from page architecture to production deployment:

- Route structure: organised 200+ routes with App Router route groups, each with its own layout, for SEO pages, partner journeys and the shop. The [B2B2C partner funnels](/projects/configurable-corporate-journeys) and [Fitshop](/projects/fitshop) are written up as separate projects.
- SEO from the API: studio, city, activity and blog pages build their metadata (title, description, canonical, Open Graph) from the backend, so the SEO team can change it without a deploy. Key pages ship structured data (JSON-LD) and sitemaps.
- Dynamic SEO pages: city pages and filtered studio listings are resolved from the URL, and redirects and 404s from the API are respected.
- Performance: device-specific LCP image preloads, reserved space on hero banners for zero layout shift, font loading that never blocks text, lazy-loaded below-the-fold sections and CDN image optimisation.
- Analytics: one tracking helper sends each event to every analytics tool, keeps campaign attribution across the whole funnel, and adds server-side conversion events with privacy-safe (hashed) user data.
- Integrations through the [BFF](/projects/backend-for-frontend): the browser only talks to the website's own server, which calls the backend and third-party services, so no backend address or key reaches the browser.
- Deployment: containerised the app as a lean Next.js standalone build, with health checks so traffic only arrives once the app is ready.`,
    architecture: `\`\`\`text
Visitor ──► Next.js server (containerised)
               │
               ├─ Server Components (SSR)
               │    metadata + page data ◄── backend APIs
               │
               ├─ Route Handlers (BFF) ──► backend · gRPC events · third-party services
               │
               └─ Client components
                    forms, maps, sliders, analytics
\`\`\``,
    decisions: `- **Server rendering for data-driven pages.** Studio, city and listing pages depend on location, the logged-in user and data that changes often, so they render on the server per request.
- Metadata owned by the backend, so the SEO team can change titles and descriptions without a deploy.
- Indexing controlled by environment, so test copies of the site never get indexed.
- No backend addresses or keys in the browser. Client calls go through the website's own server.
- Standalone output, so the container image ships only what the server needs to run.`,
    tradeoffs: `- **SSR vs SSG/ISR:** per-request rendering is always fresh and can personalise, but every request costs server time. Static or incrementally regenerated pages are faster and cheaper, but need a revalidation strategy and can't depend on cookies.
- API-driven metadata: flexible for SEO teams, but a slow or failing API delays or degrades the page head, so fallbacks matter.
- A BFF in the same Next.js app: one deploy and one language, but website traffic and API traffic scale together.
- Several analytics tools at once: each team gets its tool, but every extra third-party script competes with page performance.`,
    limitations: null,
    impact: `Measured with PageSpeed Insights on the homepage (23 Nov 2026):

- Core Web Vitals: passed on both mobile and desktop for real users (Chrome UX Report, 28 days). LCP 1.6 s, INP 110 ms, CLS 0 on mobile. LCP 1.3 s, INP 69 ms, CLS 0 on desktop.
- Lighthouse: SEO 100, Best Practices 100, Accessibility 96 on both mobile and desktop.
- Zero layout shift in lab and field data, from the reserved hero aspect ratios.`,
    lessons: "Field data and lab scores can disagree: real users pass Core Web Vitals, while Lighthouse's throttled mobile run still points at JavaScript and third-party scripts as the next thing to cut.",
  },
  relatedArticles: [],
  todos: [
    "Confirm which parts you personally built vs. the team (e.g. deployment setup, server-side conversions, analytics).",
  ],
}
