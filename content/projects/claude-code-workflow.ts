import type { Project } from "@/content/types"

export const claudeCodeWorkflow: Project = {
  id: "project-claude-code-workflow",
  slug: "claude-code-workflow",
  contentType: "project",
  title: "Claude Code Engineering Workflow",
  summary:
    "How I build features with Claude Code: a living CLAUDE.md that holds every project rule and decision, plan-first ports, server-side verification against mock backends, AI-assisted reviews and code-mapping docs. Used to build this portfolio and on a large Next.js 16 rebuild.",
  publicationStatus: "published",
  evidence: "Hands-on Implementation",
  organization: "Personal and professional projects",
  period: "2026",
  categories: ["AI", "Architecture"],
  tags: ["Claude Code", "AI-assisted Engineering", "CLAUDE.md", "Code review", "CI"],
  stack: ["Claude Code", "CLAUDE.md / AGENTS.md", "ESLint", "Vitest", "GitHub Actions", "Mock backends"],
  visual: { kind: "icon", icon: "terminal" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "AI coding agents are fast but forgetful: every session starts without the project's history, they reach for outdated framework APIs, and their changes can look right while quietly breaking behaviour. I wanted the speed without lowering the quality bar of production code.",
    challenge: `- Keep months of decisions (security model, API rules, UI rules, things the team agreed) available to the agent in every session.
- Port a large app from a React SPA to Next.js 16 screen by screen without losing behaviour.
- Verify work that a unit test can't easily cover, like login flows and backend contracts.`,
    contribution: `**1. A living CLAUDE.md as the project's memory**

- On a large rewrite, \`CLAUDE.md\` grew to cover architecture, auth, data-loading rules, per-page notes, shared components, UI rules and the folder layout.
- Rules are dated and owned: "user's rule, 2026-11-20", "decided with the user, 2026-11-03". The agent knows what is a team decision and when it was made, so it doesn't undo it.
- Code stays clean: a project rule moves all explanations out of code comments and into \`CLAUDE.md\`, so the code is short and the reasoning lives in one searchable place.
- Open questions are kept in a list at the end, so nothing the agent was unsure about is silently guessed.
- \`AGENTS.md\` tells the agent to read the docs for the installed framework version, because Next.js 16 changed APIs that models remember differently.

**2. Plan first, then port**

- Before porting a screen, the agent writes down how the old version worked and what changes (for example, which data uses Server Components, Server Actions or React Query).
- Each port records what was **not** ported and why, so nothing is lost by accident.

**3. Verification the agent runs itself**

- \`npm run lint\` and \`npm run build\` must pass after every change. In this portfolio, CI runs lint, typecheck, tests and the build on every PR.
- For login and other flows a unit test can't cover well, the agent runs the app against a small mock backend and checks the whole flow end to end.

**4. AI-assisted reviews and docs**

- Review checklists: a checklist for new code (auth, Server Actions, cookies, logging) that is read before adding any action, cookie or backend call.
- Code maps: for complex third-party SDK integrations, a doc traces where each SDK call gets its config from. It turned token bugs into lookups.

**5. Grounded content**

- Every claim in this portfolio's case studies is either measured or removed. Numbers like the Lighthouse scores were measured, not guessed.`,
    architecture: `\`\`\`text
CLAUDE.md / AGENTS.md  ── rules, decisions (dated), architecture, open questions
        │ read every session
        ▼
Task ──► plan (doc or notes) ──► small change ──► agent runs checks
                                                   ├─ lint · typecheck · tests · build
                                                   └─ mock backend for end-to-end flows
        ▼
Human review of the diff ──► commit ──► CI on PR
        │
        └─ new decision? ──► written back into CLAUDE.md
\`\`\``,
    decisions: `- **Write decisions down, not in chat.** Anything agreed in a session goes into \`CLAUDE.md\` with a date, so the next session starts from it.
- Checks you can run, not opinions. "Build, lint and the end-to-end flow pass" instead of "looks good".
- Docs over memory for frameworks. The agent reads the installed version's docs before using an API it isn't sure about.
- Review every diff like a colleague's PR, especially for auth, money and data access.
- Measure or remove. Numbers in docs and case studies are measured, or they don't go in.`,
    tradeoffs: `- **A long CLAUDE.md** gives rich context but costs tokens and needs pruning, or stale notes start misleading the agent.
- Agent speed vs review time: the agent writes faster than a human can review, so changes must stay small to keep review real.
- Comments in CLAUDE.md instead of code: one place for reasoning, but a reader of a single file sees less context.`,
    limitations: null,
    impact: "Used to build this portfolio with its RAG assistant, and on a large Next.js 16 rebuild (auth, BFF, Server Actions and ported screens).",
    lessons: "Most mistakes the agent made were caught by running something (build, tests, the real flow), not by reading the diff once.",
  },
  relatedArticles: ["article-engineering-with-claude-code"],
  todos: [],
}
