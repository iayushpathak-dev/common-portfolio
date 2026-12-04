"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import { ApiError, useJobApi } from "@/components/findjobs/use-admin-api"
import { Button } from "@/components/ui/button"
import type { Agent, GrowthData, Report, Snapshot, Task } from "@/lib/growth/schema"

// Private /growth dashboard: what every agent is doing, what changed, and what each day's numbers say.
// Read-only: a daily automated job writes the data through /api/growth/ingest.

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "tasks", label: "Videos" },
  { id: "reports", label: "Daily reports" },
] as const
type Tab = (typeof TABS)[number]["id"]

const STATUS_LABEL: Record<Task["status"], string> = {
  planned: "Planned",
  making: "Making",
  scheduled: "Scheduled",
  published: "Published",
  dropped: "Dropped",
}
const STATUS_STYLE: Record<Task["status"], string> = {
  planned: "bg-muted text-muted-foreground",
  making: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  scheduled: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  published: "bg-green-500/15 text-green-700 dark:text-green-300",
  dropped: "bg-red-500/15 text-red-700 dark:text-red-300",
}
type StepStatus = Task["steps"][number]["status"]
const STEP_LABEL: Record<StepStatus, string> = { todo: "to do", doing: "doing", done: "done", blocked: "blocked" }
const CATEGORY_LABEL: Record<Task["steps"][number]["category"], string> = {
  research: "Research",
  test: "Testing in the real apps",
  make: "Making (script, voices, render)",
  distribute: "Reddit + Instagram + comments",
  analyze: "Numbers + analysis",
  gate: "Quality gate",
}
const CATEGORY_ORDER = Object.keys(CATEGORY_LABEL) as Task["steps"][number]["category"][]
const latestSnapshot = (t: Task): Snapshot | undefined => t.snapshots[t.snapshots.length - 1]

const fmt = (n: number | undefined, suffix = "") => (n === undefined ? "–" : `${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1)}${suffix}`)

export function GrowthDashboard() {
  const call = useJobApi()
  const [data, setData] = useState<GrowthData | null>(null)
  const [checked, setChecked] = useState(false)
  const [tab, setTab] = useState<Tab>("overview")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      setData(await call<GrowthData>("/api/growth"))
      setError("")
      return true
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setData(null)
      else setError((err as Error).message)
      return false
    } finally {
      setBusy(false)
      setChecked(true)
    }
  }, [call])

  useEffect(() => {
    // Opens straight away when this browser is already logged in.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved data once on mount is intended
    void load()
  }, [load])

  async function logout() {
    await call("/api/growth/logout", { method: "POST" }).catch(() => {})
    setData(null)
  }

  if (!checked) return <main className="p-6 text-sm text-muted-foreground">Loading…</main>
  if (!data) return <LoginForm call={call} onDone={load} error={error} />

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Growth</h1>
          <p className="text-sm text-muted-foreground">
            AI Made Usable: agents, tasks and daily reports.
            {data.updatedAt && <> Updated {new Date(data.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.</>}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => load()} disabled={busy}>
            Refresh
          </Button>
          <Button variant="ghost" size="sm" onClick={logout}>
            Log out
          </Button>
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b" aria-label="Dashboard sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm ${tab === t.id ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {error && (
        <p role="status" className="rounded-md border border-destructive p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {tab === "overview" && <Overview data={data} onOpen={setTab} />}
      {tab === "tasks" && <TasksPanel agents={data.agents} tasks={data.tasks} />}
      {tab === "reports" && <ReportsPanel reports={data.reports} />}
    </main>
  )
}

function LoginForm({ call, onDone, error: loadError }: { call: ReturnType<typeof useJobApi>; onDone: () => Promise<boolean>; error: string }) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-3 p-6">
      <h1 className="text-xl font-semibold">Growth</h1>
      <p className="text-sm text-muted-foreground">Private dashboard. Log in to continue.</p>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError("")
          try {
            await call("/api/growth/login", { method: "POST", body: { username, password } })
            setPassword("")
            await onDone()
          } catch (err) {
            setError((err as Error).message)
          } finally {
            setBusy(false)
          }
        }}
      >
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-base"
          placeholder="Username"
          autoComplete="username"
          aria-label="Username"
          required
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-base"
          placeholder="Password"
          autoComplete="current-password"
          aria-label="Password"
          required
        />
        <Button type="submit" disabled={busy || !username || !password}>
          {busy ? "Logging in…" : "Log in"}
        </Button>
      </form>
      {(error || loadError) && <p className="text-sm text-destructive">{error || loadError}</p>}
    </main>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

function Overview({ data, onOpen }: { data: GrowthData; onOpen: (tab: Tab) => void }) {
  const latest = data.reports[0]
  const steps = data.tasks.flatMap((t) => t.steps.map((s) => ({ ...s, video: t.title })))
  const counts = (agentId: string) => {
    const list = steps.filter((s) => s.agentId === agentId)
    return { done: list.filter((s) => s.status === "done").length, open: list.filter((s) => s.status !== "done").length, blocked: list.filter((s) => s.status === "blocked").length }
  }
  const byStatus = (st: Task["status"]) => data.tasks.filter((t) => t.status === st).length
  const published = data.tasks.filter((t) => t.status === "published")
  const totalViews = published.reduce((sum, t) => sum + (latestSnapshot(t)?.views ?? 0), 0)
  const upcoming = data.tasks
    .filter((t) => t.status === "planned" || t.status === "making" || t.status === "scheduled")
    .sort((a, b) => (a.publishAt ?? "").localeCompare(b.publishAt ?? ""))
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-5">
      {data.targets.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">Targets</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.targets.map((t) => (
              <div key={t.label} className="rounded-lg border p-3">
                <p className="text-sm font-medium">{t.label}</p>
                <p className="text-2xl font-semibold">
                  {t.current || "–"} <span className="text-sm font-normal text-muted-foreground">/ {t.target}</span>
                </p>
                {t.deadline && <p className="text-xs text-muted-foreground">by {t.deadline}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {latest ? (
        <section className="flex flex-col gap-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">Latest report · {latest.date}</h2>
            <button type="button" onClick={() => onOpen("reports")} className="text-sm text-muted-foreground underline">
              All reports
            </button>
          </div>
          {latest.headline && <p className="text-sm">{latest.headline}</p>}
          <Metrics report={latest} />
          {latest.conclusion && <Block title="Conclusion" items={[latest.conclusion]} />}
          <Block title="What we improve next" items={latest.nextImprovements} />
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">No daily report yet.</p>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={String(byStatus("published"))} label="Videos published" />
        <Stat value={fmt(totalViews)} label="Views on tracked videos" />
        <Stat value={String(byStatus("scheduled"))} label="Scheduled" />
        <Stat value={String(byStatus("making") + byStatus("planned"))} label="Making / planned" />
      </section>

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Coming up</h2>
            <button type="button" onClick={() => onOpen("tasks")} className="text-sm text-muted-foreground underline">
              All videos
            </button>
          </div>
          {upcoming.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
              <span>
                <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[t.status]}`}>{STATUS_LABEL[t.status]}</span>
                {t.episode && <span className="text-muted-foreground">{t.episode} · </span>}
                {t.title}
              </span>
              <span className="text-muted-foreground">{t.publishAt}</span>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Agents</h2>
        {data.agents.length === 0 && <p className="text-sm text-muted-foreground">No agents yet.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {data.agents.map((a) => {
            const c = counts(a.id)
            const current = steps.find((s) => s.agentId === a.id && s.status === "doing")
            return (
              <div key={a.id} className="flex flex-col gap-1 rounded-lg border p-3">
                <p className="font-medium">{a.name}</p>
                {a.role && <p className="text-xs text-muted-foreground">{a.role}</p>}
                {a.categories.length > 0 && <p className="text-xs text-muted-foreground">{a.categories.map((c) => CATEGORY_LABEL[c]).join(" · ")}</p>}
                <p className="text-sm">
                  {c.done} done · {c.open} open{c.blocked ? ` · ${c.blocked} blocked` : ""}
                </p>
                {current && (
                  <p className="text-sm text-muted-foreground">
                    Now: {current.title} ({current.video})
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Metrics({ report }: { report: Report }) {
  const m = report.metrics
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Stat value={fmt(m.views)} label="Views" />
      <Stat value={fmt(m.subscribers)} label="Subscribers" />
      <Stat value={m.subsGained === undefined ? "–" : `${m.subsGained >= 0 ? "+" : ""}${m.subsGained}`} label="Subs gained" />
      <Stat value={fmt(m.stayedToWatchPct, "%")} label="Stayed to watch" />
      <Stat value={fmt(m.avgViewedPct, "%")} label="Avg % watched" />
      <Stat value={fmt(m.outsideIndiaPct, "%")} label="Views outside India" />
    </div>
  )
}

function Block({ title, items, tone }: { title: string; items: string[]; tone?: "good" | "bad" }) {
  if (items.length === 0) return null
  const color = tone === "good" ? "text-green-700 dark:text-green-300" : tone === "bad" ? "text-red-700 dark:text-red-300" : ""
  return (
    <div className="flex flex-col gap-1">
      <h3 className={`text-sm font-semibold ${color}`}>{title}</h3>
      {items.length === 1 ? (
        <p className="whitespace-pre-line text-sm">{items[0]}</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function TasksPanel({ agents, tasks }: { agents: Agent[]; tasks: Task[] }) {
  const [type, setType] = useState<"all" | Task["type"]>("all")
  const [status, setStatus] = useState<"all" | Task["status"]>("all")
  const names = useMemo(() => new Map(agents.map((a) => [a.id, a.name])), [agents])
  const list = tasks
    .filter((t) => (type === "all" || t.type === type) && (status === "all" || t.status === status))
    .sort((a, b) => (b.publishAt ?? "").localeCompare(a.publishAt ?? ""))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-md border bg-background px-2 py-1 text-sm" aria-label="Type">
          <option value="all">Shorts + long videos</option>
          <option value="short">Shorts</option>
          <option value="long">Long videos</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="rounded-md border bg-background px-2 py-1 text-sm" aria-label="Status">
          <option value="all">All statuses</option>
          {(Object.keys(STATUS_LABEL) as Task["status"][]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <span className="self-center text-sm text-muted-foreground">{list.length} videos</span>
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">No videos here.</p>}
      {list.map((t) => (
        <VideoCard key={t.id} task={t} names={names} />
      ))}
    </div>
  )
}

function VideoCard({ task: t, names }: { task: Task; names: Map<string, string> }) {
  const [open, setOpen] = useState(false)
  const last = latestSnapshot(t)
  return (
    <article className="flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[t.status]}`}>{STATUS_LABEL[t.status]}</span>
        <span className="rounded-full border px-2 py-0.5 text-xs">{t.type === "long" ? "Long" : "Short"}</span>
        <span className="font-medium">{t.title}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        {t.episode && `${t.episode} · `}
        {t.publishAt}
        {t.youtubeId && (
          <>
            {" · "}
            <a className="underline" href={`https://youtu.be/${t.youtubeId}`} target="_blank" rel="noreferrer">
              open on YouTube
            </a>
          </>
        )}
      </p>
      {last && (
        <p className="text-sm">
          {fmt(last.views)} views · {fmt(last.stayedToWatchPct, "%")} stayed · {fmt(last.avgViewedPct, "%")} avg watched · {fmt(last.subsGained)} subs · {fmt(last.likes)} likes ·{" "}
          {fmt(last.comments)} comments <span className="text-xs text-muted-foreground">({last.label ?? last.at})</span>
        </p>
      )}
      {t.conclusion && <Field label="Conclusion" value={t.conclusion} />}
      <button type="button" onClick={() => setOpen(!open)} className="self-start text-sm text-muted-foreground underline" aria-expanded={open}>
        {open ? "Hide details" : "Show details"}
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t pt-3">
          {t.idea && <Field label="Idea" value={t.idea} />}
          {t.plan.frame1 && <Field label="Frame 1" value={t.plan.frame1} />}
          {t.plan.test && <Field label="The test" value={t.plan.test} />}
          {t.plan.hook && <Field label="Cliffhanger / hook" value={t.plan.hook} />}
          {t.plan.reddit && <Field label="Reddit" value={t.plan.reddit} />}
          {t.plan.instagram && <Field label="Instagram" value={t.plan.instagram} />}
          {t.whatWasDone && <Field label="What was done" value={t.whatWasDone} />}
          {t.changes && <Field label="What changed" value={t.changes} />}
          {t.steps.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">Who did what</h3>
              {CATEGORY_ORDER.filter((c) => t.steps.some((s) => s.category === c)).map((c) => (
                <div key={c} className="rounded-md bg-muted/50 p-2">
                  <p className="text-xs font-medium text-muted-foreground">{CATEGORY_LABEL[c]}</p>
                  <ul className="mt-1 space-y-1 text-sm">
                    {t.steps
                      .filter((s) => s.category === c)
                      .map((s, i) => (
                        <li key={i}>
                          <span className="font-medium">{names.get(s.agentId) ?? s.agentId}</span>: {s.title}{" "}
                          <span className="text-muted-foreground">({STEP_LABEL[s.status]})</span>
                          {s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {t.snapshots.length > 0 && (
            <div className="overflow-x-auto">
              <h3 className="mb-1 text-sm font-semibold">Numbers over time (Windsor.ai)</h3>
              <table className="w-full min-w-[560px] text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 pr-2">When</th>
                    <th className="py-1 pr-2">Views</th>
                    <th className="py-1 pr-2">Stayed</th>
                    <th className="py-1 pr-2">Avg %</th>
                    <th className="py-1 pr-2">Subs</th>
                    <th className="py-1 pr-2">Likes</th>
                    <th className="py-1 pr-2">Comments</th>
                    <th className="py-1">Outside India</th>
                  </tr>
                </thead>
                <tbody>
                  {t.snapshots.map((s) => (
                    <tr key={s.at} className="border-t">
                      <td className="py-1 pr-2">{s.label ?? s.at}</td>
                      <td className="py-1 pr-2">{fmt(s.views)}</td>
                      <td className="py-1 pr-2">{fmt(s.stayedToWatchPct, "%")}</td>
                      <td className="py-1 pr-2">{fmt(s.avgViewedPct, "%")}</td>
                      <td className="py-1 pr-2">{fmt(s.subsGained)}</td>
                      <td className="py-1 pr-2">{fmt(s.likes)}</td>
                      <td className="py-1 pr-2">{fmt(s.comments)}</td>
                      <td className="py-1">{fmt(s.outsideIndiaPct, "%")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Block title="What worked (profit)" items={t.wins} tone="good" />
          <Block title="What didn't (loss)" items={t.losses} tone="bad" />
          <Block title="What we improve next" items={t.nextImprovements} />
        </div>
      )}
    </article>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="font-medium">{label}: </span>
      <span className="whitespace-pre-line">{value}</span>
    </p>
  )
}

function ReportsPanel({ reports }: { reports: Report[] }) {
  const [open, setOpen] = useState(reports[0]?.date ?? "")
  if (reports.length === 0) return <p className="text-sm text-muted-foreground">No daily report yet.</p>
  return (
    <div className="flex flex-col gap-3">
      {reports.map((r) => (
        <section key={r.date} className="rounded-lg border">
          <button type="button" onClick={() => setOpen(open === r.date ? "" : r.date)} className="flex w-full flex-wrap items-baseline justify-between gap-2 p-3 text-left" aria-expanded={open === r.date}>
            <span className="font-semibold">{r.date}</span>
            <span className="text-sm text-muted-foreground">{r.headline}</span>
          </button>
          {open === r.date && (
            <div className="flex flex-col gap-4 border-t p-3">
              <Metrics report={r} />
              {r.videos.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm">
                    <thead className="text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="py-1 pr-2">Video</th>
                        <th className="py-1 pr-2">Views</th>
                        <th className="py-1 pr-2">Stayed</th>
                        <th className="py-1 pr-2">Avg %</th>
                        <th className="py-1 pr-2">Subs</th>
                        <th className="py-1 pr-2">Likes</th>
                        <th className="py-1">Comments</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.videos.map((v, i) => (
                        <tr key={i} className="border-t align-top">
                          <td className="py-1 pr-2">
                            {v.title}
                            {v.type === "long" && <span className="ml-1 text-xs text-muted-foreground">(long)</span>}
                            {v.note && <span className="block text-xs text-muted-foreground">{v.note}</span>}
                          </td>
                          <td className="py-1 pr-2">{fmt(v.views)}</td>
                          <td className="py-1 pr-2">{fmt(v.stayedToWatchPct, "%")}</td>
                          <td className="py-1 pr-2">{fmt(v.avgViewedPct, "%")}</td>
                          <td className="py-1 pr-2">{fmt(v.subsGained)}</td>
                          <td className="py-1 pr-2">{fmt(v.likes)}</td>
                          <td className="py-1">{fmt(v.comments)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <Block title="Changes made" items={r.changesMade} />
              <Block title="What worked (profit)" items={r.wins} tone="good" />
              <Block title="What didn't (loss)" items={r.losses} tone="bad" />
              {r.conclusion && <Block title="Conclusion" items={[r.conclusion]} />}
              <Block title="What we improve next" items={r.nextImprovements} />
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
