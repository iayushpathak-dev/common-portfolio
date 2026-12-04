"use client"

import { useCallback, useEffect, useState } from "react"

import type { Call } from "@/components/findjobs/use-admin-api"
import { OpsBoard } from "@/components/ops/ops-board"
import { RunStrip } from "@/components/ops/run-strip"
import type { OpsData } from "@/lib/ops/schema"
import { WORKSPACES } from "@/lib/ops/workspaces"

// The job agents' pipeline inside /findjobs. Uses the /findjobs login; Claude writes the data.

export function AgentsPanel({ call }: { call: Call }) {
  const config = WORKSPACES.jobs
  const [data, setData] = useState<OpsData | null>(null)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    try {
      setData(await call<OpsData>(config.api))
      setError("")
    } catch (err) {
      setError((err as Error).message)
    }
  }, [call, config.api])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved data once on mount is intended
    void load()
    const timer = setInterval(() => void load(), 60_000)
    return () => clearInterval(timer)
  }, [load])

  if (error) return <p className="rounded-md border border-destructive p-3 text-sm text-destructive">{error}</p>
  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>
  return (
    <div className="flex flex-col gap-3">
      <RunStrip call={call} current="jobs" />
      <p className="text-sm text-muted-foreground">
        {config.purpose}{" "}
        {data.updatedAt && `Last update by Claude: ${new Date(data.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.`}
      </p>
      <OpsBoard config={config} data={data} />
    </div>
  )
}
