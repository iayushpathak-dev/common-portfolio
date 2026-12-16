import type { Project } from "@/content/types"

export const configurableCorporateJourneys: Project = {
  id: "project-configurable-corporate-journeys",
  slug: "configurable-corporate-journeys",
  contentType: "project",
  title: "Config-Driven B2B2C Partner Membership Funnels",
  aka: "Corporate partner landing pages",
  summary:
    "Co-branded, multi-step sign-up pages through which partner companies' employees and customers buy memberships (B2B2C). Every partner page is built from shared steps and a JSON config.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Architecture", "Integrations"],
  tags: ["Configuration-driven UI", "B2B2C", "Multi-step funnel", "Corporate", "Next.js"],
  stack: ["Next.js App Router", "React.js", "React Context", "Route Handlers", "CMS APIs", "Tailwind CSS"],
  featured: true,
  visual: { kind: "icon", icon: "settings" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Memberships were also sold through partner companies like employers, insurers and banks. Each partner needed its own branded page where its users could verify eligibility, pick a plan and pay.`,
    challenge: `Every partner wanted different branding, plans and rules, and new partners kept joining. Building each page separately would mean many copies of the same checkout.`,
    contribution: `I designed the system and built all 20 partner journeys on it.

- Made each partner a JSON config (branding, steps, plans, rules) rendered by shared templates.
- Built reusable steps like plan selection, OTP verification, add-ons, address and payment that can be turned on or off per partner.
- Loaded plans and prices from a CMS, so the business team can change them without a release.`,
    architecture: null,
    decisions: `- **Configuration over new pages.** A new partner is a config entry, not new code.
- **Verify first, then show partner pricing.**
- **Partner identity added on the server,** never in the browser.`,
    tradeoffs: `- Config-driven pages make new partners fast, but very custom requests can stretch the config.
- Multi-step flows keep each screen simple on mobile, but every extra step is a chance for users to drop off.`,
    limitations: null,
    impact: `20 partner journeys (employers, insurers and banks) run on this shared system.`,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
