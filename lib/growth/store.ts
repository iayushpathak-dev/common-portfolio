import "server-only"

import { emptyGrowthData, growthDataSchema, type GrowthData } from "@/lib/growth/schema"
import { getRedis } from "@/lib/redis"

// Storage for the private /growth dashboard: one Redis key holding the whole JSON document.
// Without Redis: an in-memory copy under `next dev` (lost on restart), otherwise null.

const KEY = "growth:data"

export interface GrowthStore {
  load(): Promise<GrowthData>
  save(data: GrowthData): Promise<void>
}

const devStore = globalThis as typeof globalThis & { __devGrowthData?: GrowthData }

export function getGrowthStore(): GrowthStore | null {
  const redis = getRedis()
  if (redis) {
    return {
      async load() {
        const raw = await redis.get<unknown>(KEY)
        if (!raw) return emptyGrowthData()
        const value = typeof raw === "string" ? safeJson(raw) : raw
        const parsed = growthDataSchema.safeParse(value)
        return parsed.success ? parsed.data : emptyGrowthData()
      },
      async save(data) {
        await redis.set(KEY, JSON.stringify(data))
      },
    }
  }
  if (process.env.NODE_ENV !== "development") return null
  return {
    async load() {
      return structuredClone(devStore.__devGrowthData ?? emptyGrowthData())
    },
    async save(data) {
      devStore.__devGrowthData = structuredClone(data)
    },
  }
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}
