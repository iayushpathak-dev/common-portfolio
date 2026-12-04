"use client"

import { useCallback, useEffect, useState } from "react"

import { ApiError, useJobApi } from "@/components/findjobs/use-admin-api"
import { OpsBoard, type OpsView } from "@/components/ops/ops-board"
import { RunStrip } from "@/components/ops/run-strip"
import { Button } from "@/components/ui/button"
import type { Action } from "@/lib/ops/schema"
import { WORKSPACES, type WorkspaceId } from "@/lib/ops/workspaces"

// A full ops dashboard page (/growth, /skill-growth): one shared login, then the board.

export function OpsPage({ workspace }: { workspace: Exclude<WorkspaceId, "jobs"> }) {
  const config = WORKSPACES[workspace]
  const call = useJobApi()
  const [data, setData] = useState<OpsView | null>(null)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setBusy(true)
    try {
      setData(await call<OpsView>(config.api))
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
  }, [call, config.api])

  useEffect(() => {
    // Opens straight away when this browser is already logged in.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading saved data once on mount is intended
    void load()
    // Keep the board fresh while it is open, so a running pipeline moves on screen.
    const timer = setInterval(() => void load(), 60_000)
    return () => clearInterval(timer)
  }, [load])

  const onAction = useCallback(
    async (action: Action) => {
      try {
        await call(`${config.api}/action`, { method: "POST", body: action })
        await load()
        return true
      } catch (err) {
        setError((err as Error).message)
        return false
      }
    },
    [call, config.api, load],
  )

  async function logout() {
    await call("/api/ops/logout", { method: "POST" }).catch(() => {})
    setData(null)
  }

  if (!checked) return <main className="p-6 text-sm text-muted-foreground">Loading…</main>
  if (!data) return <LoginForm title={config.title} call={call} onDone={load} error={error} />

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold">{config.title}</h1>
          <p className="text-sm text-muted-foreground">{config.purpose}</p>
          <p className="text-xs text-muted-foreground">
            {data.updatedAt
              ? `Last update by Claude: ${new Date(data.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
              : "No update from Claude yet."}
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
      <RunStrip call={call} current={workspace} />
      {error && (
        <p role="status" className="rounded-md border border-destructive p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <OpsBoard config={config} data={data} onAction={onAction} />
    </main>
  )
}

function LoginForm({
  title,
  call,
  onDone,
  error: loadError,
}: {
  title: string
  call: ReturnType<typeof useJobApi>
  onDone: () => Promise<boolean>
  error: string
}) {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  return (
    <main className="mx-auto flex max-w-sm flex-col gap-3 p-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">Private dashboard. Log in to continue.</p>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError("")
          try {
            await call("/api/ops/login", {
              method: "POST",
              body: { username, password },
            })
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
