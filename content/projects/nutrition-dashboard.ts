import type { Project } from "@/content/types"

export const nutritionDashboard: Project = {
  id: "project-nutrition-dashboard",
  slug: "nutrition-dashboard",
  contentType: "project",
  title: "Nutrition Dashboard",
  summary:
    "A JSON-driven dashboard that lets a team of dietitians manage diet plans, follow-ups and a food library for 60,000+ users.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Architecture"],
  tags: ["React.js", "JSON-driven UI", "Schema-driven tables", "Admin dashboard", "CRUD"],
  stack: ["React.js", "JavaScript", "Configuration-driven UI", "REST APIs"],
  featured: true,
  visual: { kind: "icon", icon: "layout-dashboard" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Dietitians needed one tool to review member health information, create and assign diet plans and follow up, without a developer building every screen by hand.`,
    challenge: `Most screens were lists and forms over different APIs. Building each one by hand would mean copying the same table, filter and pagination code many times.`,
    contribution: `I built the dashboard and its configuration-driven UI.

- Built a table renderer where each screen is described by a JSON config, so new screens need config, not new code.
- Added built-in create, edit, delete, filters, search and pagination for every screen.
- Built reusable diet plan templates that dietitians can assign quickly, adjusted for allergies.
- Added a food library and a quick way to send renewal payment links.`,
    architecture: null,
    decisions: `- **Configuration over hand-built screens,** so every list behaves the same way.
- **Reusable diet templates** instead of writing every plan from scratch.`,
    tradeoffs: `- Configuration makes new screens fast, but unusual cases have to be handled in the shared renderer.
- A broken config can break a screen, so configs need to be checked.`,
    limitations: null,
    impact: `Used by 20+ dietitians to manage plans for 60,000+ users.`,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
