// The three private "ops" dashboards on this site. Each one is run by agents (Claude as CEO
// plus worker agents); Claude writes tasks and reports through the ingest API, and Ayush reads
// them here. This file only describes how each dashboard is laid out. It holds no secrets and is
// safe to import on the client.

export type WorkspaceId = "growth" | "skill" | "jobs"

export type Tone = "neutral" | "active" | "waiting" | "good" | "bad"

export type WorkspaceConfig = {
  id: WorkspaceId
  title: string
  path: string
  /** Where the dashboard reads its data. */
  api: string
  purpose: string
  howItWorks: string[]
  /** The agent pipeline, left to right, shown at the top of the dashboard. */
  flow: { name: string; does: string; you?: boolean }[]
  /** What one task is called here ("video", "job"…). */
  taskNoun: string
  /**
   * "time" groups tasks as Published / Today / Upcoming / Planned (content on a calendar);
   * "stage" groups them by pipeline stage.
   */
  groupBy: "time" | "stage"
  /** Stages where Ayush starts the work himself ("Make this video"). */
  startStages: string[]
  /** Stages where Ayush asks Claude to write the script first (no credits spent). */
  scriptStages: string[]
  /** Stages where Ayush can ask Claude for edits. Empty = every stage. */
  editStages: string[]
  /** Plain words for each stage, shown on the card. */
  statusText: Record<string, string>
  startLabel: string
  stages: { id: string; label: string; tone: Tone; hint: string }[]
  kinds: { id: string; label: string }[]
  categories: { id: string; label: string }[]
  /** Numbers a task can track over time, and numbers a daily report can carry. */
  metrics: { id: string; label: string; suffix?: string }[]
  reportMetrics: { id: string; label: string; suffix?: string }[]
}

const GROWTH: WorkspaceConfig = {
  id: "growth",
  title: "YouTube growth",
  path: "/growth",
  api: "/api/growth",
  purpose: "AI Made Usable: every Short and long video from idea to results, and what we learn from each one.",
  howItWorks: [
    "Each card is one video. First Claude writes only the script (press \u201cWrite the script\u201d), and your edits change the script. The video is made, and credits are spent, only when you press \u201cMake this video\u201d.",
    "Scout researches every day: what our published videos taught us (keep, stop, add), trending videos and other channels. It writes the mental model in the Research tab and updates the Master Checklist. Press \u201cResearch this\u201d on any card, or ask in the Research tab, and Scout looks into it.",
    "Lab tests the real AI apps, Studio makes the video, Buzz prepares Reddit and Instagram, Gatekeeper checks every rule, Pulse reads the numbers.",
    "Yes and No buttons wait for you on ready videos. Before anything is published Claude also asks for one final go in the chat.",
    "After publishing, numbers from Windsor.ai are added over time (1 hour, day 1, day 3) with what worked, what didn't and what we change next.",
  ],
  flow: [
    { name: "Scout", does: "Daily research, checklist" },
    { name: "Lab", does: "Tests the 3 AI apps" },
    { name: "Studio", does: "Makes the video" },
    { name: "Buzz", does: "Reddit, Insta, comments" },
    { name: "Gatekeeper", does: "Checks every rule" },
    { name: "You", does: "Say yes in chat", you: true },
    { name: "Pulse", does: "Numbers and lessons" },
  ],
  taskNoun: "video",
  groupBy: "time",
  startStages: ["script"],
  scriptStages: ["planned"],
  editStages: ["planned", "script"],
  startLabel: "Make this video",
  statusText: {
    planned: "Idea only, no script yet",
    script: "Script ready, video not made",
    making: "Being made",
    waiting: "Video ready, needs your yes",
    scheduled: "Scheduled on YouTube",
    published: "Published",
    dropped: "Dropped",
  },
  stages: [
    {
      id: "planned",
      label: "Planned",
      tone: "neutral",
      hint: "Idea and test are written down",
    },
    {
      id: "script",
      label: "Script ready",
      tone: "active",
      hint: "Script written, video not made (no credits spent yet)",
    },
    {
      id: "making",
      label: "Making",
      tone: "active",
      hint: "Agents are testing and building it",
    },
    {
      id: "waiting",
      label: "Needs your yes",
      tone: "waiting",
      hint: "Ready, waiting for your approval",
    },
    {
      id: "scheduled",
      label: "Scheduled",
      tone: "active",
      hint: "Set to go live in YouTube Studio",
    },
    {
      id: "published",
      label: "Published",
      tone: "good",
      hint: "Live, numbers are being tracked",
    },
    {
      id: "dropped",
      label: "Dropped",
      tone: "bad",
      hint: "Not made, with the reason",
    },
  ],
  kinds: [
    { id: "short", label: "Short" },
    { id: "long", label: "Long video" },
  ],
  categories: [
    { id: "research", label: "Research" },
    { id: "test", label: "Testing in the real apps" },
    { id: "make", label: "Making the video" },
    { id: "distribute", label: "Reddit, Instagram, comments" },
    { id: "gate", label: "Quality gate" },
    { id: "analyze", label: "Numbers and lessons" },
  ],
  metrics: [
    { id: "views", label: "Views" },
    { id: "stayedToWatchPct", label: "Stayed to watch", suffix: "%" },
    { id: "avgViewedPct", label: "Avg watched", suffix: "%" },
    { id: "subsGained", label: "Subs" },
    { id: "likes", label: "Likes" },
    { id: "comments", label: "Comments" },
    { id: "shares", label: "Shares" },
    { id: "outsideIndiaPct", label: "Outside India", suffix: "%" },
  ],
  reportMetrics: [
    { id: "views", label: "Views" },
    { id: "subscribers", label: "Subscribers" },
    { id: "subsGained", label: "Subs gained" },
    { id: "stayedToWatchPct", label: "Stayed to watch", suffix: "%" },
    { id: "avgViewedPct", label: "Avg watched", suffix: "%" },
    { id: "outsideIndiaPct", label: "Outside India", suffix: "%" },
  ],
}

const SKILL: WorkspaceConfig = {
  id: "skill",
  title: "Skill growth",
  path: "/skill-growth",
  api: "/api/skill-growth",
  purpose: "The portfolio: content that sounds human, skills the market wants, what visitors ask, and freelance work.",
  howItWorks: [
    "Each card is one piece of work: a content fix, a skill or technology to add, a visitor insight, a new assistant answer or a freelance lead.",
    "Guard checks the content (human words, no company internals). Radar researches technologies for your goals. Insight reads visitors, assistant questions and freelance chances.",
    "Nothing changes on the site, in the assistant or in an email until you say yes in the chat with Claude.",
    "Daily reports show the site numbers and what we change next.",
  ],
  flow: [
    { name: "Guard", does: "Human words, no internals" },
    { name: "Radar", does: "Skills the market wants" },
    { name: "Insight", does: "Visitors, questions, freelance" },
    { name: "You", does: "Say yes in chat", you: true },
    { name: "Live", does: "Site, assistant, email" },
  ],
  taskNoun: "item",
  groupBy: "stage",
  startStages: ["idea"],
  scriptStages: [],
  editStages: [],
  startLabel: "Start this",
  statusText: { idea: "Not started", working: "In progress", waiting: "Ready, needs your yes", live: "Live", dropped: "Dropped" },
  stages: [
    {
      id: "idea",
      label: "Found",
      tone: "neutral",
      hint: "Spotted by an agent",
    },
    {
      id: "working",
      label: "Working",
      tone: "active",
      hint: "Being researched or drafted",
    },
    {
      id: "waiting",
      label: "Needs your yes",
      tone: "waiting",
      hint: "Draft ready, waiting for your approval",
    },
    {
      id: "live",
      label: "Live",
      tone: "good",
      hint: "On the site, in the assistant or sent",
    },
    {
      id: "dropped",
      label: "Dropped",
      tone: "bad",
      hint: "Not worth doing, with the reason",
    },
  ],
  kinds: [
    { id: "content", label: "Content fix" },
    { id: "skill", label: "Skill / technology" },
    { id: "insight", label: "Visitor insight" },
    { id: "answer", label: "Assistant answer" },
    { id: "freelance", label: "Freelance" },
  ],
  categories: [
    { id: "content", label: "Content check" },
    { id: "research", label: "Market research" },
    { id: "analytics", label: "Visitors and questions" },
    { id: "freelance", label: "Freelance" },
    { id: "build", label: "Building it" },
  ],
  metrics: [
    { id: "visitors", label: "Visitors" },
    { id: "chats", label: "Assistant chats" },
    { id: "unanswered", label: "Unanswered" },
    { id: "contactClicks", label: "Contact clicks" },
    { id: "leads", label: "Leads" },
  ],
  reportMetrics: [
    { id: "visitors", label: "Visitors" },
    { id: "chats", label: "Assistant chats" },
    { id: "unanswered", label: "Unanswered questions" },
    { id: "contactClicks", label: "Contact clicks" },
    { id: "leads", label: "Freelance leads" },
  ],
}

const JOBS: WorkspaceConfig = {
  id: "jobs",
  title: "Job agents",
  path: "/findjobs",
  api: "/api/findjobs/agents",
  purpose: "Every job the agents found, from the first find to the final answer.",
  howItWorks: [
    "Hunter finds jobs posted in the last 7 days. Probe researches the company and scores the fit. Coach writes your prep plan, the resume brief and the mail. Closer builds and tests the resume.",
    "When a job reaches “Needs your yes”, Claude lists it in the chat. Only the numbers you approve are applied to or mailed.",
    "After applying, Closer tracks replies and follow-ups until the job is closed.",
  ],
  flow: [
    { name: "Hunter", does: "Jobs from the last 7 days" },
    { name: "Probe", does: "Company research, fit score" },
    { name: "Coach", does: "Prep plan, resume brief, mail" },
    { name: "Closer", does: "Resume, tests it" },
    { name: "You", does: "Pick jobs in chat", you: true },
    { name: "Closer", does: "Applies, follows up" },
  ],
  taskNoun: "job",
  groupBy: "stage",
  startStages: [],
  scriptStages: [],
  editStages: [],
  startLabel: "Go ahead",
  statusText: {
    found: "Found",
    researched: "Researched",
    prepared: "Ready to apply",
    waiting: "Needs your yes",
    applied: "Applied",
    interview: "Interview",
    offer: "Offer",
    closed: "Closed",
  },
  stages: [
    {
      id: "found",
      label: "Found",
      tone: "neutral",
      hint: "Posted in the last 7 days",
    },
    {
      id: "researched",
      label: "Researched",
      tone: "active",
      hint: "Company and fit checked",
    },
    {
      id: "prepared",
      label: "Prepared",
      tone: "active",
      hint: "Prep plan, resume and mail ready",
    },
    {
      id: "waiting",
      label: "Needs your yes",
      tone: "waiting",
      hint: "Waiting for your approval to apply",
    },
    {
      id: "applied",
      label: "Applied",
      tone: "good",
      hint: "Sent, being followed up",
    },
    {
      id: "interview",
      label: "Interview",
      tone: "good",
      hint: "A round is booked",
    },
    { id: "offer", label: "Offer", tone: "good", hint: "Offer in hand" },
    {
      id: "closed",
      label: "Closed",
      tone: "bad",
      hint: "Rejected, skipped or no reply",
    },
  ],
  kinds: [{ id: "job", label: "Job" }],
  categories: [
    { id: "hunt", label: "Finding the job" },
    { id: "research", label: "Company research" },
    { id: "prep", label: "Prep, resume brief, mail" },
    { id: "apply", label: "Resume, apply, follow-up" },
  ],
  metrics: [
    { id: "fitScore", label: "Fit score", suffix: "/10" },
    { id: "daysSinceApplied", label: "Days since applied" },
  ],
  reportMetrics: [
    { id: "found", label: "Jobs found" },
    { id: "shortlisted", label: "Shortlisted" },
    { id: "applied", label: "Applied" },
    { id: "replies", label: "Replies" },
    { id: "interviews", label: "Interviews" },
  ],
}

export const WORKSPACES: Record<WorkspaceId, WorkspaceConfig> = {
  growth: GROWTH,
  skill: SKILL,
  jobs: JOBS,
}
