import { z } from "zod"

import type { WorkspaceConfig } from "@/lib/ops/workspaces"

// Data of one ops dashboard (growth, skill or jobs). Claude writes it through the ingest API;
// the dashboard only reads it. Stage, kind, category and metric ids are checked against the
// workspace's config, so a typo is refused instead of showing up as a blank card.

const text = (max: number) => z.string().trim().max(max)
const id = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_.:-]+$/, "Use letters, numbers, - _ . : only")
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
const lines = (max: number) => z.array(text(600)).max(max).default([])
const numbers = z.record(z.string().max(40), z.number()).default({})

export const STEP_STATUSES = ["todo", "doing", "done", "blocked"] as const

export const agentSchema = z.object({
  id,
  name: text(60).min(1),
  role: text(400).default(""),
})

export const stepSchema = z.object({
  category: id,
  agentId: id,
  title: text(200).min(1),
  status: z.enum(STEP_STATUSES),
  note: text(1000).optional(),
})

/** Numbers for one task at one point in time (1 h, day 1, day 3…). */
export const snapshotSchema = z.object({
  at: z.string().min(1).max(40),
  label: text(40).optional(),
  values: numbers,
})

export const taskSchema = z.object({
  id,
  kind: id,
  stage: id,
  title: text(200).min(1),
  /** Short tag shown on the card: "Ep 3", a company name… */
  ref: text(80).optional(),
  /** When it is due or goes live, in plain words ("5 Dec, 07:30 IST"). Also used for sorting. */
  when: text(60).optional(),
  link: z.string().url().max(500).optional(),
  /** What Ayush is asked to approve, when the task waits for his yes. */
  needsYes: text(600).optional(),
  details: z
    .array(z.object({ label: text(60).min(1), value: text(2000) }))
    .max(20)
    .default([]),
  /** The script, written before any credits are spent on voices or video. Edits change this first. */
  script: text(8000).optional(),
  /** Why this idea: evidence from trends, other channels and our own numbers. */
  research: z
    .array(z.object({ point: text(600).min(1), source: z.string().url().max(500).optional() }))
    .max(20)
    .default([]),
  steps: z.array(stepSchema).max(30).default([]),
  snapshots: z.array(snapshotSchema).max(60).default([]),
  wins: lines(20),
  losses: lines(20),
  conclusion: text(2000).optional(),
  next: lines(20),
})

export const reportSchema = z.object({
  date,
  headline: text(300).default(""),
  metrics: numbers,
  changesMade: lines(30),
  wins: lines(30),
  losses: lines(30),
  conclusion: text(3000).default(""),
  next: lines(30),
})

/** A research note for the whole dashboard (trends, other channels, what our numbers say). */
export const researchSchema = z.object({
  id,
  date,
  title: text(200).min(1),
  findings: lines(20),
  /** What we change because of it. */
  actions: lines(20),
  /** The mental model: how we now think this works, in a few lines. */
  model: text(2000).optional(),
  /** What we keep doing, stop doing and add, learned from published videos. */
  keep: lines(20),
  stop: lines(20),
  add: lines(20),
  /** Changes made to the Master Checklist because of this research. */
  checklistChanges: lines(20),
  sources: z
    .array(z.object({ title: text(200).min(1), url: z.string().url().max(500) }))
    .max(20)
    .default([]),
})

export const targetSchema = z.object({
  label: text(120).min(1),
  target: text(60),
  current: text(60).default(""),
  deadline: text(40).default(""),
})

/** Is this pipeline running right now, and where. Claude sets it when a run starts, moves, and ends. */
export const runSchema = z.object({
  state: z.enum(["running", "idle", "failed"]).default("idle"),
  /** Which box of the workspace's flow is working now (0 = first). */
  flowIndex: z.number().int().min(0).max(20).optional(),
  activity: text(300).default(""),
  taskId: id.optional(),
  startedAt: z.string().max(40).optional(),
  updatedAt: z.string().max(40).optional(),
  lastResult: text(300).optional(),
})

export const idleRun = (): z.infer<typeof runSchema> => ({
  state: "idle",
  activity: "",
})

export const opsDataSchema = z.object({
  updatedAt: z.string().max(40).default(""),
  run: runSchema.default(idleRun),
  agents: z.array(agentSchema).max(20).default([]),
  tasks: z.array(taskSchema).max(1000).default([]),
  reports: z.array(reportSchema).max(400).default([]),
  research: z.array(researchSchema).max(200).default([]),
  targets: z.array(targetSchema).max(20).default([]),
})

/**
 * What Ayush did on the dashboard: yes/no on a task that waits for him, and notes asking Claude to
 * improve something. Kept apart from the tasks, so Claude's next update never overwrites it.
 */
export const FEEDBACK_STATUSES = ["new", "seen", "done"] as const
export const inboxEntrySchema = z.object({
  decision: z
    .object({
      state: z.enum(["yes", "no", "make", "script"]),
      at: z.string().max(40),
      note: text(1000).optional(),
    })
    .optional(),
  feedback: z
    .array(
      z.object({
        id: z.string().max(40),
        at: z.string().max(40),
        text: text(2000).min(1),
        status: z.enum(FEEDBACK_STATUSES),
        /** "edit": change this task. "research": research this task or topic. */
        kind: z.enum(["edit", "research"]).default("edit"),
      }),
    )
    .max(50)
    .default([]),
})
export const inboxSchema = z.record(z.string().max(80), inboxEntrySchema).default({})

/** Notes and research requests about the whole dashboard, not one task, are kept under this id. */
export const WORKSPACE_INBOX_ID = "_dashboard"

/** A button press or note from the dashboard. */
export const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("yes"),
    taskId: id,
    note: text(1000).optional(),
  }),
  z.object({
    action: z.literal("no"),
    taskId: id,
    note: text(1000).optional(),
  }),
  z.object({ action: z.literal("make"), taskId: id }),
  z.object({ action: z.literal("script"), taskId: id }),
  z.object({ action: z.literal("undo"), taskId: id }),
  z.object({
    action: z.literal("feedback"),
    taskId: id,
    text: text(2000).min(1),
  }),
  z.object({
    action: z.literal("research"),
    taskId: id,
    text: text(2000).min(1),
  }),
])

/** "merge" upserts agents and tasks by id and reports by date; "replace" overwrites everything. */
export const ingestSchema = z.object({
  mode: z.enum(["merge", "replace"]).default("merge"),
  // Plain optional fields (no defaults), so a merge that leaves a field out keeps what is stored.
  data: z
    .object({
      run: runSchema.optional(),
      agents: z.array(agentSchema).max(20).optional(),
      tasks: z.array(taskSchema).max(1000).optional(),
      reports: z.array(reportSchema).max(400).optional(),
      research: z.array(researchSchema).max(200).optional(),
      targets: z.array(targetSchema).max(20).optional(),
    })
    .default({}),
  removeTaskIds: z.array(id).max(200).default([]),
  /** Claude marks Ayush's notes as seen or done. */
  feedbackStatus: z
    .array(
      z.object({
        taskId: id,
        feedbackId: z.string().max(40),
        status: z.enum(FEEDBACK_STATUSES),
      }),
    )
    .max(200)
    .default([]),
})

export type Agent = z.infer<typeof agentSchema>
export type Step = z.infer<typeof stepSchema>
export type Task = z.infer<typeof taskSchema>
export type Snapshot = z.infer<typeof snapshotSchema>
export type Report = z.infer<typeof reportSchema>
export type Run = z.infer<typeof runSchema>
export type Target = z.infer<typeof targetSchema>
export type OpsData = z.infer<typeof opsDataSchema>
export type Ingest = z.infer<typeof ingestSchema>
export type Inbox = z.infer<typeof inboxSchema>
export type InboxEntry = z.infer<typeof inboxEntrySchema>
export type Action = z.infer<typeof actionSchema>

export const emptyOpsData = (): OpsData => ({
  updatedAt: "",
  run: idleRun(),
  agents: [],
  tasks: [],
  reports: [],
  research: [],
  targets: [],
})

/** Ids that don't exist in this workspace (wrong stage, kind, category or metric). */
export function checkAgainstConfig(data: Ingest["data"], config: WorkspaceConfig): string[] {
  const stages = new Set(config.stages.map((s) => s.id))
  const kinds = new Set(config.kinds.map((k) => k.id))
  const categories = new Set(config.categories.map((c) => c.id))
  const metrics = new Set(config.metrics.map((m) => m.id))
  const reportMetrics = new Set(config.reportMetrics.map((m) => m.id))
  const errors: string[] = []
  for (const t of data.tasks ?? []) {
    if (!stages.has(t.stage)) errors.push(`${t.id}: unknown stage "${t.stage}"`)
    if (!kinds.has(t.kind)) errors.push(`${t.id}: unknown kind "${t.kind}"`)
    for (const s of t.steps) if (!categories.has(s.category)) errors.push(`${t.id}: unknown category "${s.category}"`)
    for (const snap of t.snapshots) for (const k of Object.keys(snap.values)) if (!metrics.has(k)) errors.push(`${t.id}: unknown metric "${k}"`)
  }
  if (data.run?.flowIndex !== undefined && data.run.flowIndex >= config.flow.length) errors.push(`run: flowIndex ${data.run.flowIndex} is past the pipeline`)
  for (const r of data.reports ?? []) for (const k of Object.keys(r.metrics)) if (!reportMetrics.has(k)) errors.push(`report ${r.date}: unknown metric "${k}"`)
  return errors.slice(0, 20)
}

function upsert<T>(current: T[], incoming: T[] | undefined, key: (item: T) => string) {
  if (!incoming) return current
  const map = new Map(current.map((item) => [key(item), item]))
  for (const item of incoming) map.set(key(item), item)
  return [...map.values()]
}

/** Upserts tasks by id; a task's snapshots are merged by time, so numbers can arrive one pull at a time. */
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
export function applyIngest(current: OpsData, ingest: Ingest, now = new Date()): OpsData {
  const incoming = ingest.data
  const next: OpsData =
    ingest.mode === "replace"
      ? {
          ...emptyOpsData(),
          ...Object.fromEntries(Object.entries(incoming).filter(([, v]) => v !== undefined)),
        }
      : {
          updatedAt: current.updatedAt,
          run: incoming.run ?? current.run,
          agents: upsert(current.agents, incoming.agents, (a) => a.id),
          tasks: mergeTasks(current.tasks, incoming.tasks),
          reports: upsert(current.reports, incoming.reports, (r) => r.date),
          research: upsert(current.research, incoming.research, (r) => r.id),
          targets: incoming.targets ?? current.targets,
        }
  const removed = new Set(ingest.removeTaskIds)
  next.tasks = next.tasks.filter((t) => !removed.has(t.id))
  next.reports = [...next.reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 400)
  next.research = [...next.research].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 200)
  next.updatedAt = now.toISOString()
  if (incoming.run) next.run = { ...next.run, updatedAt: now.toISOString() }
  return next
}

/** Applies a dashboard button press or note to the inbox. Pure. */
export function applyAction(inbox: Inbox, action: Action, now = new Date(), newId = () => `${now.getTime()}`): Inbox {
  const at = now.toISOString()
  const entry: InboxEntry = structuredClone(inbox[action.taskId] ?? { feedback: [] })
  if (action.action === "yes" || action.action === "no") entry.decision = { state: action.action, at, note: action.note }
  else if (action.action === "make") entry.decision = { state: "make", at }
  else if (action.action === "script") entry.decision = { state: "script", at }
  else if (action.action === "undo") delete entry.decision
  else
    entry.feedback = [
      ...entry.feedback,
      { id: newId(), at, text: action.text, status: "new" as const, kind: action.action === "research" ? ("research" as const) : ("edit" as const) },
    ].slice(-50)
  return { ...inbox, [action.taskId]: entry }
}

/** Claude's seen/done marks on Ayush's notes. Pure. */
export function applyFeedbackStatus(inbox: Inbox, updates: Ingest["feedbackStatus"]): Inbox {
  if (updates.length === 0) return inbox
  const next = structuredClone(inbox)
  for (const u of updates) {
    const note = next[u.taskId]?.feedback.find((f) => f.id === u.feedbackId)
    if (note) note.status = u.status
  }
  return next
}
