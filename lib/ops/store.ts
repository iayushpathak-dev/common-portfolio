import "server-only"

import { emptyOpsData, inboxSchema, opsDataSchema, type Inbox, type OpsData } from "@/lib/ops/schema"
import type { WorkspaceId } from "@/lib/ops/workspaces"
import { getRedis } from "@/lib/redis"

// Storage for the ops dashboards: one Redis key per workspace holding its JSON document
// (well under the free Upstash plan's limits). Without Redis: in memory under `next dev`.

const key = (id: WorkspaceId) => `ops:${id}`

export interface OpsStore {
  load(): Promise<OpsData>
  save(data: OpsData): Promise<void>
  loadInbox(): Promise<Inbox>
  saveInbox(inbox: Inbox): Promise<void>
}

const devStore = globalThis as typeof globalThis & {
  __devOps?: Partial<Record<WorkspaceId, OpsData>>
  __devInbox?: Partial<Record<WorkspaceId, Inbox>>
}

function parseInbox(raw: unknown): Inbox {
  let value = raw
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw)
    } catch {
      return {}
    }
  }
  const parsed = inboxSchema.safeParse(value ?? {})
  return parsed.success ? parsed.data : {}
}

function parse(raw: unknown): OpsData {
  let value = raw
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw)
    } catch {
      return emptyOpsData()
    }
  }
  const parsed = opsDataSchema.safeParse(value)
  return parsed.success ? parsed.data : emptyOpsData()
}

export function getOpsStore(id: WorkspaceId): OpsStore | null {
  const redis = getRedis()
  if (redis) {
    return {
      load: async () => parse(await redis.get<unknown>(key(id))),
      save: async (data) => {
        await redis.set(key(id), JSON.stringify(data))
      },
      loadInbox: async () => parseInbox(await redis.get<unknown>(`${key(id)}:inbox`)),
      saveInbox: async (inbox) => {
        await redis.set(`${key(id)}:inbox`, JSON.stringify(inbox))
      },
    }
  }
  if (process.env.NODE_ENV !== "development") return null
  devStore.__devOps ??= {}
  devStore.__devInbox ??= {}
  return {
    loadInbox: async () => structuredClone(devStore.__devInbox![id] ?? {}),
    saveInbox: async (inbox) => {
      devStore.__devInbox![id] = structuredClone(inbox)
    },
    load: async () => structuredClone(devStore.__devOps![id] ?? emptyOpsData()),
    save: async (data) => {
      devStore.__devOps![id] = structuredClone(data)
    },
  }
}
