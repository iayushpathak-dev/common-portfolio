"use client"

import { useMemo, useState } from "react"
import { ArrowRight, ChevronDown, ExternalLink, Search } from "lucide-react"

import { isStale } from "@/components/ops/run-strip"
import {
  WORKSPACE_INBOX_ID,
  type Action,
  type Agent,
  type Inbox,
  type InboxEntry,
  type OpsData,
  type Report,
  type Run,
  type Step,
  type Task,
} from "@/lib/ops/schema"
import type { Tone, WorkspaceConfig } from "@/lib/ops/workspaces"

// The body of an ops dashboard: the agent pipeline, what waits for Ayush, the agents, every task
// grouped by stage, and the daily reports. Read-only: Claude writes the data.

const TONE: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  active: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  waiting: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  good: "bg-green-500/15 text-green-700 dark:text-green-300",
  bad: "bg-red-500/15 text-red-700 dark:text-red-300",
}
const BAR: Record<Tone, string> = {
  neutral: "bg-muted-foreground/40",
  active: "bg-blue-500",
  waiting: "bg-amber-500",
  good: "bg-green-500",
  bad: "bg-red-500",
}
const STEP_DOT: Record<Step["status"], string> = {
  todo: "bg-muted-foreground/30",
  doing: "bg-blue-500",
  done: "bg-green-500",
  blocked: "bg-red-500",
}
const STEP_LABEL: Record<Step["status"], string> = {
  todo: "to do",
  doing: "working",
  done: "done",
  blocked: "blocked",
}

export type OpsView = OpsData & { inbox: Inbox }
export type OnAction = (action: Action) => Promise<boolean>

const NOTE_LABEL: Record<InboxEntry["feedback"][number]["status"], string> = {
  new: "Sent to Claude",
  seen: "Claude is on it",
  done: "Done",
}

const fmt = (n: number | undefined, suffix = "") => (n === undefined ? "–" : `${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1)}${suffix}`)

export function OpsBoard({ config, data, onAction }: { config: WorkspaceConfig; data: OpsView; onAction: OnAction }) {
  const [tab, setTab] = useState<"pipeline" | "reports" | "research">("pipeline")
  const [stage, setStage] = useState("all")

  const stageOf = useMemo(() => new Map(config.stages.map((s) => [s.id, s])), [config])
  const waiting = data.tasks.filter((t) => stageOf.get(t.stage)?.tone === "waiting")

  return (
    <div className="flex flex-col gap-6">
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">How this dashboard works</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          {config.howItWorks.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>

      <RunBanner config={config} run={data.run} tasks={data.tasks} />

      <Pipeline config={config} data={data} stage={stage} onStage={(s) => (setStage(s), setTab("pipeline"))} />

      {waiting.length > 0 && (
        <section className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">Needs your yes ({waiting.length})</h2>
          <p className="text-sm text-muted-foreground">
            Press Yes or No here. For anything that goes out (publish, apply, mail), Claude also asks for one final go in the chat.
          </p>
          <ul className="flex flex-col gap-2">
            {waiting.map((t) => (
              <li key={t.id} className="flex flex-col gap-2 rounded-md border bg-background p-3 text-sm">
                <p className="font-medium">
                  {t.ref && <span className="text-muted-foreground">{t.ref} · </span>}
                  {t.title}
                </p>
                {t.needsYes && <p className="text-muted-foreground">{t.needsYes}</p>}
                <Decision taskId={t.id} entry={data.inbox[t.id]} onAction={onAction} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="flex gap-1 border-b" aria-label="Dashboard sections">
        {(
          [
            ["pipeline", `All ${config.taskNoun}s`],
            ["reports", "Daily reports"],
            ["research", "Research"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`border-b-2 px-3 py-2 text-sm ${tab === id ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "pipeline" && <Board config={config} data={data} stage={stage} onStage={setStage} onAction={onAction} />}
      {tab === "reports" && <Reports config={config} reports={data.reports} />}
      {tab === "research" && <Research notes={data.research} entry={data.inbox[WORKSPACE_INBOX_ID]} onAction={onAction} />}

      <Targets data={data} />
      <Agents agents={data.agents} tasks={data.tasks} />
    </div>
  )
}

const time = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : ""

/** Says plainly whether this pipeline is running, which agent is on it and on which task. */
function RunBanner({ config, run, tasks }: { config: WorkspaceConfig; run: Run; tasks: Task[] }) {
  const agent = run.flowIndex !== undefined ? config.flow[run.flowIndex]?.name : undefined
  const task = tasks.find((t) => t.id === run.taskId)
  if (run.state === "idle") {
    return (
      <p className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-muted-foreground">
        <span className="inline-block size-2 rounded-full bg-muted-foreground/40" aria-hidden />
        Pipeline is idle.{run.lastResult ? ` Last run: ${run.lastResult}` : ""}
      </p>
    )
  }
  const stale = isStale(run)
  const failed = run.state === "failed"
  const tone = failed || stale ? "border-red-500/40 bg-red-500/5" : "border-green-500/40 bg-green-500/5"
  return (
    <section className={`flex flex-col gap-1 rounded-lg border px-3 py-2 ${tone}`} aria-live="polite">
      <p className="flex items-center gap-2 text-sm font-medium">
        <span
          className={`inline-block size-2 rounded-full ${failed || stale ? "bg-red-500" : "animate-pulse bg-green-500 motion-reduce:animate-none"}`}
          aria-hidden
        />
        {failed ? "Last run failed" : stale ? "Running, but no update for over 90 minutes" : "Running now"}
        {agent && <span>· {agent}</span>}
      </p>
      {(run.activity || task) && (
        <p className="text-sm">
          {run.activity}
          {task && (
            <span className="text-muted-foreground">
              {" "}
              · {task.ref ? `${task.ref} ` : ""}
              {task.title}
            </span>
          )}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        {run.startedAt && `Started ${time(run.startedAt)}`}
        {run.updatedAt && ` · last update ${time(run.updatedAt)}`}
      </p>
    </section>
  )
}

/** The agents in order, then every stage with how many tasks sit in it. */
function Pipeline({ config, data, stage, onStage }: { config: WorkspaceConfig; data: OpsData; stage: string; onStage: (s: string) => void }) {
  return (
    <section className="flex flex-col gap-3" aria-label="Pipeline">
      <h2 className="font-semibold">Pipeline</h2>
      <ol className="flex items-stretch gap-1 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:gap-y-2 [&::-webkit-scrollbar]:hidden">
        {config.flow.map((f, i) => {
          const live = data.run.state === "running" && data.run.flowIndex === i
          return (
            <li key={`${f.name}-${i}`} className="flex shrink-0 items-center gap-1">
              <div
                aria-current={live ? "step" : undefined}
                className={`min-w-28 rounded-md border px-3 py-2 ${live ? "border-green-500 bg-green-500/10 ring-2 ring-green-500/30" : f.you ? "border-amber-500/50 bg-amber-500/10" : "bg-muted/40"}`}
              >
                <p
                  className={`flex items-center gap-1.5 text-sm font-medium ${live ? "text-green-700 dark:text-green-300" : f.you ? "text-amber-800 dark:text-amber-300" : ""}`}
                >
                  {live && <span className="inline-block size-2 animate-pulse rounded-full bg-green-500 motion-reduce:animate-none" aria-hidden />}
                  {f.name}
                </p>
                <p className="text-xs text-muted-foreground">{live ? "Working now" : f.does}</p>
              </div>
              {i < config.flow.length - 1 && <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap gap-2">
        {config.stages.map((s) => {
          const count = data.tasks.filter((t) => t.stage === s.id).length
          const active = stage === s.id
          return (
            <button
              key={s.id}
              type="button"
              title={s.hint}
              onClick={() => onStage(active ? "all" : s.id)}
              aria-pressed={active}
              className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm ${TONE[s.tone]} ${active ? "ring-2 ring-foreground/40" : ""}`}
            >
              {s.label}
              <span className="font-semibold">{count}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function Targets({ data }: { data: OpsData }) {
  if (data.targets.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Targets</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {data.targets.map((t) => (
          <div key={t.label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t.label}</p>
            <p className="text-xl font-semibold">
              {t.current || "–"} <span className="text-sm font-normal text-muted-foreground">/ {t.target}</span>
            </p>
            {t.deadline && <p className="text-xs text-muted-foreground">by {t.deadline}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}

function Agents({ agents, tasks }: { agents: Agent[]; tasks: Task[] }) {
  if (agents.length === 0) return null
  const steps = tasks.flatMap((t) => t.steps.map((s) => ({ ...s, task: t.title })))
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Agents</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((a) => {
          const mine = steps.filter((s) => s.agentId === a.id)
          const now = mine.find((s) => s.status === "doing")
          return (
            <div key={a.id} className="flex flex-col gap-1 rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{a.name}</p>
                <span className="text-xs text-muted-foreground">{agentCounts(mine)}</span>
              </div>
              {a.role && <p className="line-clamp-2 text-xs text-muted-foreground">{a.role}</p>}
              <p className="mt-1 text-sm">
                {now ? (
                  <>
                    <span className="mr-1 inline-block size-2 rounded-full bg-blue-500" aria-hidden />
                    {now.title} <span className="text-muted-foreground">· {now.task}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">Nothing in progress</span>
                )}
              </p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function agentCounts(steps: Step[]) {
  const n = (status: Step["status"]) => steps.filter((s) => s.status === status).length
  const parts = [n("doing") && `${n("doing")} working`, n("blocked") && `${n("blocked")} blocked`, n("done") && `${n("done")} done`].filter(Boolean)
  return parts.length ? parts.join(" · ") : "Free"
}

function Board({
  config,
  data,
  stage,
  onStage,
  onAction,
}: {
  config: WorkspaceConfig
  data: OpsView
  stage: string
  onStage: (s: string) => void
  onAction: OnAction
}) {
  const [kind, setKind] = useState("all")
  const [query, setQuery] = useState("")
  const agentNames = useMemo(() => new Map(data.agents.map((a) => [a.id, a.name])), [data.agents])
  const q = query.trim().toLowerCase()
  const visible = data.tasks.filter(
    (t) =>
      (kind === "all" || t.kind === kind) &&
      (stage === "all" || t.stage === stage) &&
      (!q || `${t.title} ${t.ref ?? ""} ${t.when ?? ""}`.toLowerCase().includes(q)),
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 rounded-md border px-2 py-1">
          <Search className="size-4 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search"
            className="w-36 bg-transparent text-sm outline-none"
          />
        </label>
        {config.kinds.length > 1 && (
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-md border bg-background px-2 py-1 text-sm" aria-label="Type">
            <option value="all">All types</option>
            {config.kinds.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        )}
        {stage !== "all" && (
          <button type="button" onClick={() => onStage("all")} className="text-sm text-muted-foreground underline">
            Show all stages
          </button>
        )}
        <span className="text-sm text-muted-foreground">
          {visible.length} {config.taskNoun}
          {visible.length === 1 ? "" : "s"}
        </span>
      </div>

      {visible.length === 0 && <p className="text-sm text-muted-foreground">Nothing here yet. Claude adds {config.taskNoun}s as the agents work.</p>}

      {groupTasks(config, visible).map((g) => (
        <details key={g.id} open={g.open} className="group flex flex-col gap-2">
          <summary className="flex cursor-pointer list-none items-baseline gap-2 py-1 text-sm font-semibold">
            <ChevronDown className="size-4 self-center text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
            <span className={`rounded-full px-2 py-0.5 text-xs ${TONE[g.tone]}`}>
              {g.label} · {g.tasks.length}
            </span>
            <span className="font-normal text-muted-foreground">{g.hint}</span>
          </summary>
          <div className="mt-2 flex flex-col gap-2">
            {g.tasks.map((t) => (
              <TaskCard key={t.id} task={t} config={config} agentNames={agentNames} entry={data.inbox[t.id]} onAction={onAction} />
            ))}
          </div>
        </details>
      ))}
    </div>
  )
}

/** Today's date in India, as YYYY-MM-DD, to match the "when" text Claude writes. */
const todayIST = () => new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

type Group = { id: string; label: string; hint: string; tone: Tone; open: boolean; tasks: Task[] }

/** Groups tasks for the board: by time (Published / Today / Upcoming / Planned) or by stage. */
function groupTasks(config: WorkspaceConfig, tasks: Task[]): Group[] {
  const byWhen = (a: Task, b: Task) => (a.when ?? "").localeCompare(b.when ?? "")
  if (config.groupBy === "stage") {
    return config.stages
      .map((s) => ({ id: s.id, label: s.label, hint: s.hint, tone: s.tone, open: true, tasks: tasks.filter((t) => t.stage === s.id).sort(byWhen) }))
      .filter((g) => g.tasks.length > 0)
  }
  const today = todayIST()
  const active = new Set(["making", "waiting", "scheduled"])
  const groups: Group[] = [
    {
      id: "published",
      label: "Published",
      hint: "Live on YouTube, numbers tracked",
      tone: "good",
      open: false,
      tasks: tasks.filter((t) => t.stage === "published").sort((a, b) => byWhen(b, a)),
    },
    {
      id: "today",
      label: "Today",
      hint: "Goes out today",
      tone: "waiting",
      open: true,
      tasks: tasks.filter((t) => active.has(t.stage) && (t.when ?? "").startsWith(today)).sort(byWhen),
    },
    {
      id: "upcoming",
      label: "Upcoming",
      hint: "Being made or scheduled for the next days",
      tone: "active",
      open: true,
      tasks: tasks.filter((t) => active.has(t.stage) && !(t.when ?? "").startsWith(today)).sort(byWhen),
    },
    {
      id: "planned",
      label: "Planned",
      hint: "Ideas and scripts. The video is made only when you press \u201cMake this video\u201d",
      tone: "neutral",
      open: true,
      tasks: tasks.filter((t) => t.stage === "planned" || t.stage === "script").sort(byWhen),
    },
    { id: "dropped", label: "Dropped", hint: "Not made", tone: "bad", open: false, tasks: tasks.filter((t) => t.stage === "dropped").sort(byWhen) },
  ]
  return groups.filter((g) => g.tasks.length > 0)
}

function StageBar({ task, config }: { task: Task; config: WorkspaceConfig }) {
  const path = config.stages.filter((s) => s.tone !== "bad")
  const current = config.stages.find((s) => s.id === task.stage)
  const index = path.findIndex((s) => s.id === task.stage)
  const stopped = current?.tone === "bad"
  return (
    <div className="flex gap-1" aria-label={`Stage: ${current?.label ?? task.stage}`}>
      {path.map((s, i) => (
        <span
          key={s.id}
          title={s.label}
          className={`h-1.5 flex-1 rounded-full ${stopped ? "bg-red-500/40" : i <= index ? BAR[current?.tone ?? "neutral"] : "bg-muted"}`}
        />
      ))}
    </div>
  )
}

function TaskCard({
  task: t,
  config,
  agentNames,
  entry,
  onAction,
}: {
  task: Task
  config: WorkspaceConfig
  agentNames: Map<string, string>
  entry?: InboxEntry
  onAction: OnAction
}) {
  const [open, setOpen] = useState(false)
  const kind = config.kinds.find((k) => k.id === t.kind)?.label ?? t.kind
  const last = t.snapshots[t.snapshots.length - 1]
  const waiting = config.stages.find((s) => s.id === t.stage)?.tone === "waiting"
  const canStart = config.startStages.includes(t.stage)
  const canScript = config.scriptStages.includes(t.stage)
  const canEdit = config.editStages.length === 0 || config.editStages.includes(t.stage)
  const status = config.statusText[t.stage]
  const openNotes = entry?.feedback.filter((f) => f.status !== "done").length ?? 0
  const shown = last ? config.metrics.filter((m) => last.values[m.id] !== undefined).slice(0, 4) : []

  return (
    <article className="rounded-lg border">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-col gap-2 p-3 text-left hover:bg-muted/40">
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border px-2 py-0.5">{kind}</span>
              {status && <span className={`rounded-full px-2 py-0.5 ${TONE[config.stages.find((s) => s.id === t.stage)?.tone ?? "neutral"]}`}>{status}</span>}
              {t.ref && <span>{t.ref}</span>}
              {t.when && <span>{t.when}</span>}
              {entry?.decision && (
                <span className={`rounded-full px-2 py-0.5 ${entry.decision.state === "yes" ? TONE.good : TONE.bad}`}>
                  {entry.decision.state === "make"
                    ? "You said make it"
                    : entry.decision.state === "script"
                      ? "Script asked"
                      : `You said ${entry.decision.state}`}
                </span>
              )}
              {openNotes > 0 && (
                <span className={`rounded-full px-2 py-0.5 ${TONE.active}`}>
                  {openNotes} note{openNotes === 1 ? "" : "s"} for Claude
                </span>
              )}
            </p>
            <p className="font-medium">{t.title}</p>
          </div>
          <ChevronDown className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </div>
        <StageBar task={t} config={config} />
        {shown.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {shown.map((m) => `${fmt(last!.values[m.id], m.suffix)} ${m.label.toLowerCase()}`).join(" · ")}
            <span className="text-xs"> ({last!.label ?? last!.at})</span>
          </p>
        )}
        {t.conclusion && !open && <p className="line-clamp-2 text-sm">{t.conclusion}</p>}
      </button>

      {(canStart || canScript) && (
        <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
          {canScript && (
            <StartButton taskId={t.id} action="script" label="Write the script" doneLabel="You asked for the script" entry={entry} onAction={onAction} />
          )}
          {canStart && (
            <StartButton taskId={t.id} action="make" label={config.startLabel} doneLabel="You asked Claude to make it" entry={entry} onAction={onAction} />
          )}
          {canStart && <span className="text-xs text-muted-foreground">Credits are spent only after this</span>}
          {canScript && <span className="text-xs text-muted-foreground">No credits, just the script</span>}
        </div>
      )}

      {open && (
        <div className="flex flex-col gap-4 border-t p-3">
          {t.needsYes && (
            <p className="rounded-md bg-amber-500/10 p-2 text-sm text-amber-800 dark:text-amber-300">
              <span className="font-medium">Waiting for your yes: </span>
              {t.needsYes}
            </p>
          )}
          {waiting && <Decision taskId={t.id} entry={entry} onAction={onAction} />}
          {t.script && (
            <div className="flex flex-col gap-1 rounded-md border p-3">
              <h4 className="text-sm font-semibold">Script</h4>
              <p className="whitespace-pre-line text-sm">{t.script}</p>
            </div>
          )}
          {t.research.length > 0 && (
            <div className="flex flex-col gap-1">
              <h4 className="text-sm font-semibold">Why this idea (research)</h4>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {t.research.map((r, i) => (
                  <li key={i}>
                    {r.point}{" "}
                    {r.source && (
                      <a href={r.source} target="_blank" rel="noreferrer" className="text-muted-foreground underline">
                        source
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {t.details.length > 0 && (
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
              {t.details.map((d) => (
                <div key={d.label} className="contents">
                  <dt className="text-muted-foreground">{d.label}</dt>
                  <dd className="whitespace-pre-line">{d.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {t.link && (
            <a href={t.link} target="_blank" rel="noreferrer" className="flex w-fit items-center gap-1 text-sm underline">
              Open <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
          <WhoDidWhat steps={t.steps} config={config} agentNames={agentNames} />
          <Numbers task={t} config={config} />
          <Outcome wins={t.wins} losses={t.losses} conclusion={t.conclusion} next={t.next} />
          <div className="grid gap-3 sm:grid-cols-2">
            {canEdit && (
              <AskBox
                title="Ask Claude to improve"
                placeholder="Example: make the hook funnier, use a US city, shorter title"
                button="Send to Claude"
                kind="edit"
                taskId={t.id}
                entry={entry}
                onAction={onAction}
              />
            )}
            <AskBox
              title="Research this"
              placeholder="Optional: what should Scout check? Leave empty to research this whole idea."
              defaultText={`Research this idea: ${t.title}`}
              button="Send to Scout"
              kind="research"
              taskId={t.id}
              entry={entry}
              onAction={onAction}
            />
          </div>
        </div>
      )}
    </article>
  )
}

/** "Make this video": nothing is made until Ayush presses it. Shows who asked and an undo. */
function StartButton({
  taskId,
  action,
  label,
  doneLabel,
  entry,
  onAction,
}: {
  taskId: string
  action: "make" | "script"
  label: string
  doneLabel: string
  entry?: InboxEntry
  onAction: OnAction
}) {
  const [busy, setBusy] = useState(false)
  const act = async (action: Action) => {
    setBusy(true)
    await onAction(action)
    setBusy(false)
  }
  if (entry?.decision?.state === action) {
    return (
      <span className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TONE.active}`}>{doneLabel}</span>
        <button type="button" disabled={busy} onClick={() => act({ action: "undo", taskId })} className="text-xs text-muted-foreground underline">
          Undo
        </button>
      </span>
    )
  }
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => act({ action, taskId })}
      className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
    >
      {label}
    </button>
  )
}

/** Yes / No for a task that waits for Ayush, with an undo. */
function Decision({ taskId, entry, onAction }: { taskId: string; entry?: InboxEntry; onAction: OnAction }) {
  const [busy, setBusy] = useState(false)
  const act = async (action: Action) => {
    setBusy(true)
    await onAction(action)
    setBusy(false)
  }
  if (entry?.decision) {
    const yes = entry.decision.state === "yes"
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${yes ? TONE.good : TONE.bad}`}>You said {yes ? "yes" : "no"}</span>
        <span className="text-xs text-muted-foreground">
          {new Date(entry.decision.at).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
          {yes ? " · Claude takes it from here" : " · Claude will drop or rework it"}
        </span>
        <button type="button" disabled={busy} onClick={() => act({ action: "undo", taskId })} className="text-xs text-muted-foreground underline">
          Undo
        </button>
      </div>
    )
  }
  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => act({ action: "yes", taskId })}
        className="rounded-md bg-green-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
      >
        Yes
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => act({ action: "no", taskId })}
        className="rounded-md border border-red-500/50 px-4 py-1.5 text-sm font-medium text-red-700 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-300"
      >
        No
      </button>
    </div>
  )
}

/** A note to Claude (edit) or Scout (research), and the notes sent before with their status. */
function AskBox({
  title,
  hint,
  placeholder,
  button,
  kind,
  taskId,
  entry,
  onAction,
  defaultText,
}: {
  defaultText?: string
  title: string
  hint?: string
  placeholder: string
  button: string
  kind: "edit" | "research"
  taskId: string
  entry?: InboxEntry
  onAction: OnAction
}) {
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const notes = (entry?.feedback ?? []).filter((n) => (n.kind ?? "edit") === kind)
  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <h4 className="text-sm font-semibold">{title}</h4>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {notes.map((n) => (
            <li key={n.id} className="flex flex-wrap items-baseline gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs ${n.status === "done" ? TONE.good : n.status === "seen" ? TONE.active : TONE.neutral}`}>
                {NOTE_LABEL[n.status]}
              </span>
              <span className="whitespace-pre-line">{n.text}</span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          const message = text.trim() || defaultText
          if (!message) {
            setError("Write something first.")
            return
          }
          setBusy(true)
          const ok = await onAction({ action: kind === "research" ? "research" : "feedback", taskId, text: message })
          setBusy(false)
          if (ok) setText("")
          else setError("Could not send. Try again.")
        }}
      >
        <textarea
          value={text}
          onChange={(e) => (setText(e.target.value), setError(""))}
          rows={2}
          placeholder={placeholder}
          aria-label={title}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        />
        {error && <p className="text-xs text-red-700 dark:text-red-300">{error}</p>}
        <button type="submit" disabled={busy} className="self-start rounded-md border px-3 py-1.5 text-sm hover:bg-muted disabled:opacity-50">
          {busy ? "Sending…" : button}
        </button>
      </form>
    </div>
  )
}

function WhoDidWhat({ steps, config, agentNames }: { steps: Step[]; config: WorkspaceConfig; agentNames: Map<string, string> }) {
  if (steps.length === 0) return null
  const groups = config.categories.filter((c) => steps.some((s) => s.category === c.id))
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold">Who did what</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {groups.map((c) => (
          <div key={c.id} className="rounded-md bg-muted/40 p-2">
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <ul className="mt-1 space-y-1 text-sm">
              {steps
                .filter((s) => s.category === c.id)
                .map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${STEP_DOT[s.status]}`} aria-hidden />
                    <span>
                      <span className="font-medium">{agentNames.get(s.agentId) ?? s.agentId}</span>: {s.title}{" "}
                      <span className="text-muted-foreground">({STEP_LABEL[s.status]})</span>
                      {s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

function Numbers({ task, config }: { task: Task; config: WorkspaceConfig }) {
  if (task.snapshots.length === 0) return null
  const cols = config.metrics.filter((m) => task.snapshots.some((s) => s.values[m.id] !== undefined))
  return (
    <div className="flex flex-col gap-1">
      <h4 className="text-sm font-semibold">Numbers over time</h4>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-normal">When</th>
              {cols.map((m) => (
                <th key={m.id} className="py-1 pr-3 font-normal">
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {task.snapshots.map((s) => (
              <tr key={s.at} className="border-t">
                <td className="py-1 pr-3">{s.label ?? s.at}</td>
                {cols.map((m) => (
                  <td key={m.id} className="py-1 pr-3">
                    {fmt(s.values[m.id], m.suffix)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function List({ title, items, tone }: { title: string; items: string[]; tone?: "good" | "bad" }) {
  if (items.length === 0) return null
  const color = tone === "good" ? "text-green-700 dark:text-green-300" : tone === "bad" ? "text-red-700 dark:text-red-300" : ""
  return (
    <div className="flex flex-col gap-1">
      <h4 className={`text-sm font-semibold ${color}`}>{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

function Outcome({ wins, losses, conclusion, next }: { wins: string[]; losses: string[]; conclusion?: string; next: string[] }) {
  if (!wins.length && !losses.length && !conclusion && !next.length) return null
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <List title="What worked" items={wins} tone="good" />
      <List title="What didn't" items={losses} tone="bad" />
      {conclusion && (
        <div className="flex flex-col gap-1 sm:col-span-2">
          <h4 className="text-sm font-semibold">Conclusion</h4>
          <p className="whitespace-pre-line text-sm">{conclusion}</p>
        </div>
      )}
      <div className="sm:col-span-2">
        <List title="What we improve next" items={next} />
      </div>
    </div>
  )
}

function Reports({ config, reports }: { config: WorkspaceConfig; reports: Report[] }) {
  const [open, setOpen] = useState(reports[0]?.date ?? "")
  if (reports.length === 0) return <p className="text-sm text-muted-foreground">No daily report yet. Claude adds one every day.</p>
  return (
    <div className="flex flex-col gap-3">
      {reports.map((r) => {
        const metrics = config.reportMetrics.filter((m) => r.metrics[m.id] !== undefined)
        return (
          <section key={r.date} className="rounded-lg border">
            <button
              type="button"
              onClick={() => setOpen(open === r.date ? "" : r.date)}
              aria-expanded={open === r.date}
              className="flex w-full items-start justify-between gap-3 p-3 text-left hover:bg-muted/40"
            >
              <span className="flex flex-col gap-1">
                <span className="font-semibold">{r.date}</span>
                {r.headline && <span className="text-sm text-muted-foreground">{r.headline}</span>}
              </span>
              <ChevronDown className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${open === r.date ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {open === r.date && (
              <div className="flex flex-col gap-4 border-t p-3">
                {metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {metrics.map((m) => (
                      <div key={m.id} className="rounded-lg border p-3">
                        <p className="text-xl font-semibold">{fmt(r.metrics[m.id], m.suffix)}</p>
                        <p className="text-xs text-muted-foreground">{m.label}</p>
                      </div>
                    ))}
                  </div>
                )}
                <List title="Changes made" items={r.changesMade} />
                <Outcome wins={r.wins} losses={r.losses} conclusion={r.conclusion} next={r.next} />
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** Research notes for the whole dashboard: what we found, what we change, and the sources. */
function Research({ notes, entry, onAction }: { notes: OpsData["research"]; entry?: InboxEntry; onAction: OnAction }) {
  return (
    <div className="flex flex-col gap-3">
      <AskBox
        title="Ask Scout to research"
        hint="Scout also researches every day by itself: what our published videos taught us, trending videos and other channels."
        placeholder="Example: why did the Breakup Test get more comments than the letter games?"
        button="Send to Scout"
        kind="research"
        taskId={WORKSPACE_INBOX_ID}
        entry={entry}
        onAction={onAction}
      />
      {notes.length === 0 && <p className="text-sm text-muted-foreground">No research note yet.</p>}
      {notes.map((n) => (
        <section key={n.id} className="flex flex-col gap-3 rounded-lg border p-3">
          <div>
            <p className="text-xs text-muted-foreground">{n.date}</p>
            <h3 className="font-semibold">{n.title}</h3>
          </div>
          {n.model && (
            <div className="flex flex-col gap-1 rounded-md bg-muted/40 p-2">
              <h4 className="text-sm font-semibold">Mental model</h4>
              <p className="whitespace-pre-line text-sm">{n.model}</p>
            </div>
          )}
          <List title="What we found" items={n.findings} />
          <div className="grid gap-3 sm:grid-cols-3">
            <List title="Keep doing" items={n.keep} tone="good" />
            <List title="Stop doing" items={n.stop} tone="bad" />
            <List title="Add" items={n.add} />
          </div>
          <List title="What we change" items={n.actions} tone="good" />
          <List title="Checklist updated" items={n.checklistChanges} />
          {n.sources.length > 0 && (
            <div className="flex flex-col gap-1">
              <h4 className="text-sm font-semibold">Sources</h4>
              <ul className="flex flex-col gap-1 text-sm">
                {n.sources.map((src) => (
                  <li key={src.url}>
                    <a href={src.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                      {src.title} <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
