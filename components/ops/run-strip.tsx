"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"

import type { Call } from "@/components/findjobs/use-admin-api"
import type { Run } from "@/lib/ops/schema"
import { WORKSPACES, type WorkspaceId } from "@/lib/ops/workspaces"

// Live strip with all three pipelines: which one is running right now, and which agent.
// Refreshes every 30 seconds while the page is open.

const NAMES: Record<WorkspaceId, string> = {
  growth: "YouTube",
  skill: "Portfolio",
  jobs: "Jobs",
}
const STALE_MS = 90 * 60 * 1000

export function isStale(run: Run, now = Date.now()) {
  return run.state === "running" && !!run.updatedAt && now - Date.parse(run.updatedAt) > STALE_MS
}

export function RunStrip({ call, current }: { call: Call; current: WorkspaceId }) {
  const [runs, setRuns] = useState<{ id: WorkspaceId; run: Run }[] | null>(null)

  const load = useCallback(async () => {
    try {
      setRuns((await call<{ runs: { id: WorkspaceId; run: Run }[] }>("/api/ops/status")).runs)
    } catch {
      // The strip is a bonus: if it can't load (other dashboard not logged in), it stays hidden.
    }
  }, [call])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load on mount, then poll
    void load()
    const timer = setInterval(() => void load(), 30_000)
    return () => clearInterval(timer)
  }, [load])

  if (!runs) return null
  return (
    <div className="flex flex-wrap gap-2" aria-label="Pipelines running now">
      {runs.map(({ id, run }) => {
        const config = WORKSPACES[id]
        const agent = run.flowIndex !== undefined ? config.flow[run.flowIndex]?.name : undefined
        const stale = isStale(run)
        const running = run.state === "running"
        const dot = run.state === "failed" || stale ? "bg-red-500" : running ? "bg-green-500" : "bg-muted-foreground/40"
        const text = run.state === "failed" ? "Failed" : stale ? "No update for 90+ min" : running ? `Running${agent ? `: ${agent}` : ""}` : "Idle"
        return (
          <Link
            key={id}
            href={config.path}
            aria-current={id === current ? "page" : undefined}
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${id === current ? "border-foreground/40 bg-muted/60" : "hover:bg-muted/40"}`}
            title={run.activity || undefined}
          >
            <span className="relative flex size-2">
              {running && !stale && <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-60 motion-reduce:hidden" />}
              <span className={`relative inline-flex size-2 rounded-full ${dot}`} />
            </span>
            <span className="font-medium">{NAMES[id]}</span>
            <span className="text-muted-foreground">{text}</span>
          </Link>
        )
      })}
    </div>
  )
}
