import type { Project } from "@/content/types"

export const feedbackSolution: Project = {
  id: "project-feedback-solution",
  slug: "feedback-solution",
  contentType: "project",
  title: "Campaign-Driven Feedback Forms",
  aka: "Feedback Solution",
  summary:
    "A multi-step feedback app where each form is built from a config that the marketing team fills in for every campaign. No developer is needed for a new form.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["Web App", "Architecture"],
  tags: ["Configuration-driven UI", "Dynamic forms", "Multi-step", "Marketing campaigns", "React.js"],
  stack: ["React.js", "JavaScript", "JSON config → schema", "localStorage", "REST APIs"],
  visual: { kind: "icon", icon: "message-square" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `Marketing ran feedback campaigns often, each with different questions. Building a new form for each one was slow, and users had to log in before answering.`,
    challenge: `Questions, order and screens change per campaign, users open the form from a link on their phone, and some questions depend on earlier answers.`,
    contribution: `I built the feedback app so that a new campaign is just data.

- Turned each campaign's config into a form schema that drives the whole UI.
- Supported text inputs, single and multi-select, radio buttons, an emoji slider and follow-up questions.
- Logged users in straight from the campaign link.
- Saved answers as users go, so a reload doesn't lose progress.`,
    architecture: null,
    decisions: `- **Campaigns as data, not code.**
- **Our own form schema between the API and the UI,** so backend changes stay in one place.
- **Login from the link,** which removed a big drop-off point.`,
    tradeoffs: `- Config-driven forms launch fast, but a completely new question type still needs code.
- A login link is smooth for users, but must be short-lived and limited to the form.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
