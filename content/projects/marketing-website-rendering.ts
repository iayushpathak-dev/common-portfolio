import type { Project } from "@/content/types"

export const marketingWebsiteRendering: Project = {
  id: "project-marketing-website-rendering",
  slug: "marketing-website-rendering",
  contentType: "project",
  title: "Consumer Website on Next.js App Router",
  aka: "Public marketing website",
  summary:
    "A large public website on the Next.js App Router, focused on SEO, fast loading on mobile and reliable conversion tracking.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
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
    kind: "icon",
    icon: "gauge",
  },
  updatedAt: "2026-12-12",
  sections: {
    problem: `The website is the main way new customers find the product. Thousands of listing pages need to rank in search, load fast on phones and stay up to date with data that changes daily.`,
    challenge: `The same codebase serves SEO pages, a searchable directory, sign-up and checkout flows, and marketing landing pages. Each needs good metadata, a fast first load and accurate tracking.`,
    contribution: `I work on the website end to end, from structure to performance.

- Set up SEO driven by backend data, so the SEO team can change titles and descriptions without a release.
- Improved Core Web Vitals with better image loading, reserved layout space and lazy loading.
- Built a single tracking helper that sends events to several analytics tools and keeps campaign attribution.
- Routed all browser calls through the website's own server, so no keys reach the browser.
- Packaged the app as a Docker container.`,
    architecture: null,
    decisions: `- **Server rendering for data that changes often.** Pages are always fresh.
- **SEO data from the backend,** so changes don't need a deploy.
- **Indexing only in production,** so test sites never show up in search.`,
    tradeoffs: `- Server rendering is always fresh, but costs server time on every request compared to static pages.
- More analytics tools give each team what it needs, but every extra script slows the page.`,
    limitations: null,
    impact: `Measured with PageSpeed Insights (Nov 2026):

- Core Web Vitals passed on mobile and desktop for real users. On mobile: LCP 1.6 s, INP 110 ms, CLS 0.
- Lighthouse: SEO 100, Best Practices 100, Accessibility 96.`,
    lessons: `Real-user data and lab scores can disagree. Real users passed Core Web Vitals, while lab tests still pointed at JavaScript and third-party scripts as the next thing to improve.`,
  },
  relatedArticles: [],
  todos: [],
}
