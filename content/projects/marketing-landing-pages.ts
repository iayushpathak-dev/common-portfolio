import type { Project } from "@/content/types"

export const marketingLandingPages: Project = {
  id: "project-marketing-landing-pages",
  slug: "marketing-landing-pages",
  contentType: "project",
  title: "Marketing Landing Pages and Membership Funnels",
  aka: "Subscription and membership pages",
  summary:
    "Landing pages for ads and marketing campaigns, all leading into one shared purchase flow: OTP login, choose a plan, pay.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Performance"],
  tags: ["Landing pages", "Conversion funnels", "A/B variants", "SEO", "Next.js"],
  stack: ["Next.js App Router", "React.js", "Tailwind CSS", "Route Handlers", "CMS APIs"],
  visual: { kind: "icon", icon: "megaphone" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Marketing runs ad, CRM and seasonal campaigns all year. Each one needs a landing page that loads fast on mobile, keeps track of where the user came from and leads to a purchase in as few steps as possible.`,
    challenge: `New campaigns and A/B variants often came with only a day or two of notice, and the same purchase steps had to work on dozens of different pages.`,
    contribution: `I build and maintain these pages.

- Built one shared purchase flow that every campaign page reuses.
- Loaded campaign content and plans from the API or CMS, so most new campaigns need content, not code.
- Kept campaign attribution (UTM and ad click IDs) through the whole flow and tracked each step in analytics.
- Added SEO for the pages that should rank, and kept campaign pages out of search.`,
    architecture: null,
    decisions: `- **One shared flow, many entry pages,** so fixes and tracking apply everywhere at once.
- **Content from the API or CMS** so marketing can launch without waiting for a release.`,
    tradeoffs: `- Many similar pages make each campaign easy to track, but old pages need regular clean-up.
- HTML from the backend gives marketing freedom, but must be sanitised before it is shown.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
