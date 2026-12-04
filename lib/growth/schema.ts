import { z } from "zod"

// Data for the private /growth dashboard. An automated daily job pushes it; the page only reads it.
//  - agents: who does what (the "CEO" plus worker agents)
//  - tasks: one per video (Short or long): plan, what each agent did, what changed,
//    number snapshots over time from Windsor.ai, wins, losses, conclusion, next improvements
//  - reports: one per day with the numbers, wins (profit), losses, conclusion and next improvements
//  - targets: the goals we track

const text = (max: number) => z.string().trim().max(max)
const id = z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9_.:-]+$/, "Use letters, numbers, - _ . : only")
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
const lines = (max: number) => z.array(text(600)).max(max).default([])

export const agentSchema = z.object({
  id,
  name: text(60).min(1),
  role: text(400).default(""),
  categories: z.array(z.enum(["research", "test", "make", "distribute", "analyze", "gate"])).max(6).default([]),
})

export const VIDEO_STATUSES = ["planned", "making", "scheduled", "published", "dropped"] as const
export const STEP_STATUSES = ["todo", "doing", "done", "blocked"] as const

/** One number snapshot of a video, pulled from Windsor.ai at a point in time (1 h, day 1, day 3…). */
export const snapshotSchema = z.object({
  at: z.string().min(1).max(40),
  label: text(40).optional(),
  views: z.number().nonnegative().optional(),
  likes: z.number().nonnegative().optional(),
  comments: z.number().nonnegative().optional(),
  shares: z.number().nonnegative().optional(),
  subsGained: z.number().optional(),
  stayedToWatchPct: z.number().min(0).max(100).optional(),
  avgViewedPct: z.number().min(0).max(1000).optional(),
  outsideIndiaPct: z.number().min(0).max(100).optional(),
})

/** The kinds of work on a video. Each agent usually owns one; agent names are chosen by Ayush. */
export const STEP_CATEGORIES = ["research", "test", "make", "distribute", "analyze", "gate"] as const

/** What one agent did for this video, in one category of work. */
export const stepSchema = z.object({
  category: z.enum(STEP_CATEGORIES),
  agentId: id,
  title: text(200).min(1),
  status: z.enum(STEP_STATUSES),
  note: text(1000).optional(),
})

/** A task is one video: a Short or a long video, from plan to results. */
export const taskSchema = z.object({
  id,
  type: z.enum(["short", "long"]),
  episode: text(60).optional(),
  title: text(200).min(1),
  status: z.enum(VIDEO_STATUSES),
  publishAt: text(40).optional(),
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{6,20}$/).optional(),
  idea: text(1000).optional(),
  plan: z
    .object({
      frame1: text(400).optional(),
      test: text(1000).optional(),
      hook: text(600).optional(),
      reddit: text(600).optional(),
      instagram: text(600).optional(),
    })
    .default({}),
  whatWasDone: text(2000).optional(),
  changes: text(2000).optional(),
  steps: z.array(stepSchema).max(30).default([]),
  snapshots: z.array(snapshotSchema).max(60).default([]),
  wins: lines(20),
  losses: lines(20),
  conclusion: text(2000).optional(),
  nextImprovements: lines(20),
})

export const videoResultSchema = z.object({
  title: text(200).min(1),
  type: z.enum(["short", "long"]).default("short"),
  published: text(40).optional(),
  views: z.number().nonnegative().optional(),
  likes: z.number().nonnegative().optional(),
  comments: z.number().nonnegative().optional(),
  shares: z.number().nonnegative().optional(),
  subsGained: z.number().optional(),
  stayedToWatchPct: z.number().min(0).max(100).optional(),
  avgViewedPct: z.number().min(0).max(1000).optional(),
  note: text(400).optional(),
})

export const reportSchema = z.object({
  date,
  headline: text(300).default(""),
  metrics: z
    .object({
      views: z.number().nonnegative().optional(),
      subscribers: z.number().nonnegative().optional(),
      subsGained: z.number().optional(),
      stayedToWatchPct: z.number().min(0).max(100).optional(),
      avgViewedPct: z.number().min(0).max(1000).optional(),
      outsideIndiaPct: z.number().min(0).max(100).optional(),
    })
    .default({}),
  videos: z.array(videoResultSchema).max(60).default([]),
  wins: lines(30),
  losses: lines(30),
  conclusion: text(3000).default(""),
  nextImprovements: lines(30),
  changesMade: lines(30),
})

export const targetSchema = z.object({
  label: text(120).min(1),
  target: text(60),
  current: text(60).default(""),
  deadline: text(40).default(""),
})

export const growthDataSchema = z.object({
  updatedAt: z.string().max(40).default(""),
  agents: z.array(agentSchema).max(20).default([]),
  tasks: z.array(taskSchema).max(1000).default([]),
  reports: z.array(reportSchema).max(400).default([]),
  targets: z.array(targetSchema).max(20).default([]),
})

/** What the daily job sends. "merge" upserts agents/tasks by id and reports by date; "replace" overwrites everything. */
export const ingestSchema = z.object({
  mode: z.enum(["merge", "replace"]).default("merge"),
  data: growthDataSchema.partial(),
  removeTaskIds: z.array(id).max(200).default([]),
})

export type Agent = z.infer<typeof agentSchema>
export type Task = z.infer<typeof taskSchema>
export type Snapshot = z.infer<typeof snapshotSchema>
export type Report = z.infer<typeof reportSchema>
export type Target = z.infer<typeof targetSchema>
export type GrowthData = z.infer<typeof growthDataSchema>
export type Ingest = z.infer<typeof ingestSchema>

export const emptyGrowthData = (): GrowthData => ({ updatedAt: "", agents: [], tasks: [], reports: [], targets: [] })

function upsert<T>(current: T[], incoming: T[] | undefined, key: (item: T) => string) {
  if (!incoming) return current
  const map = new Map(current.map((item) => [key(item), item]))
  for (const item of incoming) map.set(key(item), item)
  return [...map.values()]
}

/** Upserts videos by id. A video's snapshots are merged by time, so numbers can be sent one pull at a time. */
function mergeTasks(current: Task[], incoming: Task[] | undefined) {
  if (!incoming) return current
  const byId = new Map(current.map((t) => [t.id, t]))
  for (const task of incoming) {
    const old = byId.get(task.id)
    const snapshots = upsert(old?.snapshots ?? [], task.snapshots, (s) => s.at).sort((a, b) => a.at.localeCompare(b.at))
    byId.set(task.id, { ...task, snapshots: snapshots.slice(-60) })
  }
  return [...byId.values()]
}

/** Applies an ingest to the stored data. Pure, so it can be tested without Redis. */
export function applyIngest(current: GrowthData, ingest: Ingest, now = new Date()): GrowthData {
  const incoming = ingest.data
  let next: GrowthData
  if (ingest.mode === "replace") {
    next = { ...emptyGrowthData(), ...incoming }
  } else {
    next = {
      updatedAt: current.updatedAt,
      agents: upsert(current.agents, incoming.agents, (a) => a.id),
      tasks: mergeTasks(current.tasks, incoming.tasks),
      reports: upsert(current.reports, incoming.reports, (r) => r.date),
      targets: incoming.targets ?? current.targets,
    }
  }
  const removed = new Set(ingest.removeTaskIds)
  next.tasks = next.tasks.filter((t) => !removed.has(t.id))
  next.reports = [...next.reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 400)
  next.updatedAt = now.toISOString()
  return next
}
