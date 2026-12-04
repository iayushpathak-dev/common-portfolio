"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ExternalLink, Search } from "lucide-react";

import { isStale } from "@/components/ops/run-strip";
import type { Agent, OpsData, Report, Run, Step, Task } from "@/lib/ops/schema";
import type { Tone, WorkspaceConfig } from "@/lib/ops/workspaces";

// The body of an ops dashboard: the agent pipeline, what waits for Ayush, the agents, every task
// grouped by stage, and the daily reports. Read-only: Claude writes the data.

const TONE: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  active: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  waiting: "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  good: "bg-green-500/15 text-green-700 dark:text-green-300",
  bad: "bg-red-500/15 text-red-700 dark:text-red-300",
};
const BAR: Record<Tone, string> = {
  neutral: "bg-muted-foreground/40",
  active: "bg-blue-500",
  waiting: "bg-amber-500",
  good: "bg-green-500",
  bad: "bg-red-500",
};
const STEP_DOT: Record<Step["status"], string> = {
  todo: "bg-muted-foreground/30",
  doing: "bg-blue-500",
  done: "bg-green-500",
  blocked: "bg-red-500",
};
const STEP_LABEL: Record<Step["status"], string> = {
  todo: "to do",
  doing: "working",
  done: "done",
  blocked: "blocked",
};

const fmt = (n: number | undefined, suffix = "") =>
  n === undefined
    ? "–"
    : `${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1)}${suffix}`;

export function OpsBoard({
  config,
  data,
}: {
  config: WorkspaceConfig;
  data: OpsData;
}) {
  const [tab, setTab] = useState<"pipeline" | "reports">("pipeline");
  const [stage, setStage] = useState("all");

  const stageOf = useMemo(
    () => new Map(config.stages.map((s) => [s.id, s])),
    [config],
  );
  const waiting = data.tasks.filter(
    (t) => stageOf.get(t.stage)?.tone === "waiting",
  );

  return (
    <div className="flex flex-col gap-6">
      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          How this dashboard works
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          {config.howItWorks.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </details>

      <RunBanner config={config} run={data.run} tasks={data.tasks} />

      <Pipeline
        config={config}
        data={data}
        stage={stage}
        onStage={(s) => (setStage(s), setTab("pipeline"))}
      />

      {waiting.length > 0 && (
        <section className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
          <h2 className="font-semibold text-amber-800 dark:text-amber-300">
            Needs your yes ({waiting.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            Nothing here goes out until you approve it in the chat with Claude.
          </p>
          <ul className="flex flex-col gap-2">
            {waiting.map((t) => (
              <li
                key={t.id}
                className="rounded-md border bg-background p-3 text-sm"
              >
                <p className="font-medium">
                  {t.ref && (
                    <span className="text-muted-foreground">{t.ref} · </span>
                  )}
                  {t.title}
                </p>
                {t.needsYes && (
                  <p className="mt-1 text-muted-foreground">{t.needsYes}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Targets data={data} />
      <Agents agents={data.agents} tasks={data.tasks} />

      <nav className="flex gap-1 border-b" aria-label="Dashboard sections">
        {(
          [
            ["pipeline", `All ${config.taskNoun}s`],
            ["reports", "Daily reports"],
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

      {tab === "pipeline" ? (
        <Board config={config} data={data} stage={stage} onStage={setStage} />
      ) : (
        <Reports config={config} reports={data.reports} />
      )}
    </div>
  );
}

const time = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

/** Says plainly whether this pipeline is running, which agent is on it and on which task. */
function RunBanner({
  config,
  run,
  tasks,
}: {
  config: WorkspaceConfig;
  run: Run;
  tasks: Task[];
}) {
  const agent =
    run.flowIndex !== undefined ? config.flow[run.flowIndex]?.name : undefined;
  const task = tasks.find((t) => t.id === run.taskId);
  if (run.state === "idle") {
    return (
      <p className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-muted-foreground">
        <span
          className="inline-block size-2 rounded-full bg-muted-foreground/40"
          aria-hidden
        />
        Pipeline is idle.{run.lastResult ? ` Last run: ${run.lastResult}` : ""}
      </p>
    );
  }
  const stale = isStale(run);
  const failed = run.state === "failed";
  const tone =
    failed || stale
      ? "border-red-500/40 bg-red-500/5"
      : "border-green-500/40 bg-green-500/5";
  return (
    <section
      className={`flex flex-col gap-1 rounded-lg border px-3 py-2 ${tone}`}
      aria-live="polite"
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <span
          className={`inline-block size-2 rounded-full ${failed || stale ? "bg-red-500" : "animate-pulse bg-green-500 motion-reduce:animate-none"}`}
          aria-hidden
        />
        {failed
          ? "Last run failed"
          : stale
            ? "Running, but no update for over 90 minutes"
            : "Running now"}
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
  );
}

/** The agents in order, then every stage with how many tasks sit in it. */
function Pipeline({
  config,
  data,
  stage,
  onStage,
}: {
  config: WorkspaceConfig;
  data: OpsData;
  stage: string;
  onStage: (s: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3" aria-label="Pipeline">
      <h2 className="font-semibold">Pipeline</h2>
      <ol className="flex items-stretch gap-1 overflow-x-auto pb-1">
        {config.flow.map((f, i) => {
          const live = data.run.state === "running" && data.run.flowIndex === i;
          return (
            <li
              key={`${f.name}-${i}`}
              className="flex shrink-0 items-center gap-1"
            >
              <div
                aria-current={live ? "step" : undefined}
                className={`min-w-28 rounded-md border px-3 py-2 ${live ? "border-green-500 bg-green-500/10 ring-2 ring-green-500/30" : f.you ? "border-amber-500/50 bg-amber-500/10" : "bg-muted/40"}`}
              >
                <p
                  className={`flex items-center gap-1.5 text-sm font-medium ${live ? "text-green-700 dark:text-green-300" : f.you ? "text-amber-800 dark:text-amber-300" : ""}`}
                >
                  {live && (
                    <span
                      className="inline-block size-2 animate-pulse rounded-full bg-green-500 motion-reduce:animate-none"
                      aria-hidden
                    />
                  )}
                  {f.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {live ? "Working now" : f.does}
                </p>
              </div>
              {i < config.flow.length - 1 && (
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-2">
        {config.stages.map((s) => {
          const count = data.tasks.filter((t) => t.stage === s.id).length;
          const active = stage === s.id;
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
          );
        })}
      </div>
    </section>
  );
}

function Targets({ data }: { data: OpsData }) {
  if (data.targets.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Targets</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {data.targets.map((t) => (
          <div key={t.label} className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">{t.label}</p>
            <p className="text-xl font-semibold">
              {t.current || "–"}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {t.target}
              </span>
            </p>
            {t.deadline && (
              <p className="text-xs text-muted-foreground">by {t.deadline}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Agents({ agents, tasks }: { agents: Agent[]; tasks: Task[] }) {
  if (agents.length === 0) return null;
  const steps = tasks.flatMap((t) =>
    t.steps.map((s) => ({ ...s, task: t.title })),
  );
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-semibold">Agents</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((a) => {
          const mine = steps.filter((s) => s.agentId === a.id);
          const now = mine.find((s) => s.status === "doing");
          return (
            <div
              key={a.id}
              className="flex flex-col gap-1 rounded-lg border p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{a.name}</p>
                <span className="text-xs text-muted-foreground">
                  {agentCounts(mine)}
                </span>
              </div>
              {a.role && (
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {a.role}
                </p>
              )}
              <p className="mt-1 text-sm">
                {now ? (
                  <>
                    <span
                      className="mr-1 inline-block size-2 rounded-full bg-blue-500"
                      aria-hidden
                    />
                    {now.title}{" "}
                    <span className="text-muted-foreground">· {now.task}</span>
                  </>
                ) : (
                  <span className="text-muted-foreground">
                    Nothing in progress
                  </span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function agentCounts(steps: Step[]) {
  const n = (status: Step["status"]) =>
    steps.filter((s) => s.status === status).length;
  const parts = [
    n("doing") && `${n("doing")} working`,
    n("blocked") && `${n("blocked")} blocked`,
    n("done") && `${n("done")} done`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Free";
}

function Board({
  config,
  data,
  stage,
  onStage,
}: {
  config: WorkspaceConfig;
  data: OpsData;
  stage: string;
  onStage: (s: string) => void;
}) {
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");
  const agentNames = useMemo(
    () => new Map(data.agents.map((a) => [a.id, a.name])),
    [data.agents],
  );
  const q = query.trim().toLowerCase();
  const visible = data.tasks.filter(
    (t) =>
      (kind === "all" || t.kind === kind) &&
      (stage === "all" || t.stage === stage) &&
      (!q ||
        `${t.title} ${t.ref ?? ""} ${t.when ?? ""}`.toLowerCase().includes(q)),
  );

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
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="rounded-md border bg-background px-2 py-1 text-sm"
            aria-label="Type"
          >
            <option value="all">All types</option>
            {config.kinds.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        )}
        {stage !== "all" && (
          <button
            type="button"
            onClick={() => onStage("all")}
            className="text-sm text-muted-foreground underline"
          >
            Show all stages
          </button>
        )}
        <span className="text-sm text-muted-foreground">
          {visible.length} {config.taskNoun}
          {visible.length === 1 ? "" : "s"}
        </span>
      </div>

      {visible.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nothing here yet. Claude adds {config.taskNoun}s as the agents work.
        </p>
      )}

      {config.stages.map((s) => {
        const list = visible
          .filter((t) => t.stage === s.id)
          .sort((a, b) => (a.when ?? "").localeCompare(b.when ?? ""));
        if (list.length === 0) return null;
        return (
          <section key={s.id} className="flex flex-col gap-2">
            <h3 className="flex items-baseline gap-2 text-sm font-semibold">
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${TONE[s.tone]}`}
              >
                {s.label}
              </span>
              <span className="font-normal text-muted-foreground">
                {s.hint}
              </span>
            </h3>
            {list.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                config={config}
                agentNames={agentNames}
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}

function StageBar({ task, config }: { task: Task; config: WorkspaceConfig }) {
  const path = config.stages.filter((s) => s.tone !== "bad");
  const current = config.stages.find((s) => s.id === task.stage);
  const index = path.findIndex((s) => s.id === task.stage);
  const stopped = current?.tone === "bad";
  return (
    <div
      className="flex gap-1"
      aria-label={`Stage: ${current?.label ?? task.stage}`}
    >
      {path.map((s, i) => (
        <span
          key={s.id}
          title={s.label}
          className={`h-1.5 flex-1 rounded-full ${stopped ? "bg-red-500/40" : i <= index ? BAR[current?.tone ?? "neutral"] : "bg-muted"}`}
        />
      ))}
    </div>
  );
}

function TaskCard({
  task: t,
  config,
  agentNames,
}: {
  task: Task;
  config: WorkspaceConfig;
  agentNames: Map<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const kind = config.kinds.find((k) => k.id === t.kind)?.label ?? t.kind;
  const last = t.snapshots[t.snapshots.length - 1];
  const shown = last
    ? config.metrics.filter((m) => last.values[m.id] !== undefined).slice(0, 4)
    : [];

  return (
    <article className="rounded-lg border">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full flex-col gap-2 p-3 text-left hover:bg-muted/40"
      >
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="rounded-full border px-2 py-0.5">{kind}</span>
              {t.ref && <span>{t.ref}</span>}
              {t.when && <span>{t.when}</span>}
            </p>
            <p className="font-medium">{t.title}</p>
          </div>
          <ChevronDown
            className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </div>
        <StageBar task={t} config={config} />
        {shown.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {shown
              .map(
                (m) =>
                  `${fmt(last!.values[m.id], m.suffix)} ${m.label.toLowerCase()}`,
              )
              .join(" · ")}
            <span className="text-xs"> ({last!.label ?? last!.at})</span>
          </p>
        )}
        {t.conclusion && !open && (
          <p className="line-clamp-2 text-sm">{t.conclusion}</p>
        )}
      </button>

      {open && (
        <div className="flex flex-col gap-4 border-t p-3">
          {t.needsYes && (
            <p className="rounded-md bg-amber-500/10 p-2 text-sm text-amber-800 dark:text-amber-300">
              <span className="font-medium">Waiting for your yes: </span>
              {t.needsYes}
            </p>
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
            <a
              href={t.link}
              target="_blank"
              rel="noreferrer"
              className="flex w-fit items-center gap-1 text-sm underline"
            >
              Open <ExternalLink className="size-3" aria-hidden />
            </a>
          )}
          <WhoDidWhat steps={t.steps} config={config} agentNames={agentNames} />
          <Numbers task={t} config={config} />
          <Outcome
            wins={t.wins}
            losses={t.losses}
            conclusion={t.conclusion}
            next={t.next}
          />
        </div>
      )}
    </article>
  );
}

function WhoDidWhat({
  steps,
  config,
  agentNames,
}: {
  steps: Step[];
  config: WorkspaceConfig;
  agentNames: Map<string, string>;
}) {
  if (steps.length === 0) return null;
  const groups = config.categories.filter((c) =>
    steps.some((s) => s.category === c.id),
  );
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold">Who did what</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {groups.map((c) => (
          <div key={c.id} className="rounded-md bg-muted/40 p-2">
            <p className="text-xs font-medium text-muted-foreground">
              {c.label}
            </p>
            <ul className="mt-1 space-y-1 text-sm">
              {steps
                .filter((s) => s.category === c.id)
                .map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span
                      className={`mt-1.5 inline-block size-2 shrink-0 rounded-full ${STEP_DOT[s.status]}`}
                      aria-hidden
                    />
                    <span>
                      <span className="font-medium">
                        {agentNames.get(s.agentId) ?? s.agentId}
                      </span>
                      : {s.title}{" "}
                      <span className="text-muted-foreground">
                        ({STEP_LABEL[s.status]})
                      </span>
                      {s.note && (
                        <span className="block text-xs text-muted-foreground">
                          {s.note}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function Numbers({ task, config }: { task: Task; config: WorkspaceConfig }) {
  if (task.snapshots.length === 0) return null;
  const cols = config.metrics.filter((m) =>
    task.snapshots.some((s) => s.values[m.id] !== undefined),
  );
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
  );
}

function List({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone?: "good" | "bad";
}) {
  if (items.length === 0) return null;
  const color =
    tone === "good"
      ? "text-green-700 dark:text-green-300"
      : tone === "bad"
        ? "text-red-700 dark:text-red-300"
        : "";
  return (
    <div className="flex flex-col gap-1">
      <h4 className={`text-sm font-semibold ${color}`}>{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Outcome({
  wins,
  losses,
  conclusion,
  next,
}: {
  wins: string[];
  losses: string[];
  conclusion?: string;
  next: string[];
}) {
  if (!wins.length && !losses.length && !conclusion && !next.length)
    return null;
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
  );
}

function Reports({
  config,
  reports,
}: {
  config: WorkspaceConfig;
  reports: Report[];
}) {
  const [open, setOpen] = useState(reports[0]?.date ?? "");
  if (reports.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        No daily report yet. Claude adds one every day.
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      {reports.map((r) => {
        const metrics = config.reportMetrics.filter(
          (m) => r.metrics[m.id] !== undefined,
        );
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
                {r.headline && (
                  <span className="text-sm text-muted-foreground">
                    {r.headline}
                  </span>
                )}
              </span>
              <ChevronDown
                className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${open === r.date ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            {open === r.date && (
              <div className="flex flex-col gap-4 border-t p-3">
                {metrics.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {metrics.map((m) => (
                      <div key={m.id} className="rounded-lg border p-3">
                        <p className="text-xl font-semibold">
                          {fmt(r.metrics[m.id], m.suffix)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {m.label}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <List title="Changes made" items={r.changesMade} />
                <Outcome
                  wins={r.wins}
                  losses={r.losses}
                  conclusion={r.conclusion}
                  next={r.next}
                />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
