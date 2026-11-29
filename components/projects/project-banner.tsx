import type { CSSProperties, ReactNode } from "react"
import { ArrowRightLeft, CircleCheck, Lock } from "lucide-react"

import { ContentIcon } from "@/components/content/content-icon"
import type { ProjectSummary } from "@/content"
import type { IconKey } from "@/content/types"
import { cn } from "@/lib/utils"

/** Accent hue (oklch) per icon, so each banner gets its own colour. */
const ICON_HUES: Partial<Record<IconKey, number>> = {
  smartphone: 250,
  "shopping-bag": 340,
  "layout-dashboard": 200,
  "scan-face": 175,
  ticket: 30,
  truck: 60,
  sparkles: 295,
  settings: 220,
  plug: 140,
  megaphone: 15,
  "message-square": 185,
  "message-circle": 155,
  "app-window": 265,
  terminal: 130,
  shield: 160,
}

function hueFor(project: ProjectSummary): number {
  const v = project.visual
  if (v.kind === "browser") return 150
  if (v.kind === "diagram") return 275
  const known = ICON_HUES[v.icon]
  if (known !== undefined) return known
  let h = 0
  for (const ch of project.slug) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

function BannerFrame({ hue, watermark, children }: { hue: number; watermark?: IconKey; children: ReactNode }) {
  const style = { "--accent": `oklch(0.72 0.17 ${hue})`, "--accent-deep": `oklch(0.32 0.12 ${hue})` } as CSSProperties

  return (
    <div
      style={style}
      aria-hidden="true"
      className="relative isolate h-44 overflow-hidden rounded-xl border border-(--accent)/25 bg-linear-to-br from-hero-from to-hero-to"
    >
      {/* accent wash */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(120%_90%_at_0%_0%,var(--accent-deep),transparent_60%)] opacity-70 dark:opacity-100" />
      {/* glow behind the subject */}
      <div className="absolute top-1/2 left-1/2 -z-10 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--accent) opacity-25 blur-3xl transition-opacity duration-500 group-hover:opacity-40" />
      {/* grid */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,color-mix(in_oklch,var(--accent)_18%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklch,var(--accent)_18%,transparent)_1px,transparent_1px)] mask-[radial-gradient(ellipse_70%_80%_at_50%_50%,black,transparent)] bg-size-[22px_22px]" />
      {/* watermark */}
      {watermark && (
        <ContentIcon
          name={watermark}
          className="absolute -right-6 -bottom-8 -z-10 size-44 rotate-[-14deg] text-(--accent) opacity-10 transition-transform duration-500 group-hover:rotate-[-6deg]"
        />
      )}
      {/* bottom sheen */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-(--accent)/70 to-transparent" />
      <div className="grid h-full place-items-center">{children}</div>
    </div>
  )
}

function Connector({ label }: { label?: string }) {
  return (
    <span className="flex flex-col items-center gap-0.5">
      {label && <span className="text-[9px] tracking-wide text-muted-foreground">{label}</span>}
      <ArrowRightLeft className="size-4 text-(--accent)" />
    </span>
  )
}

export function ProjectBanner({ project }: { project: ProjectSummary }) {
  const visual = project.visual
  const hue = hueFor(project)

  if (visual.kind === "diagram") {
    const box =
      "rounded-md border border-(--accent)/40 bg-background/75 px-2 py-1 text-center text-[11px] leading-tight shadow-sm backdrop-blur"
    return (
      <BannerFrame hue={hue}>
        <div className="flex items-center gap-1.5 px-3">
          <div className="flex flex-col gap-2">
            {visual.clients.map((c) => (
              <span key={c} className={box}>
                {c}
              </span>
            ))}
          </div>
          <Connector label="HTTP" />
          <span className={cn(box, "border-(--accent)/80 px-3 py-3 font-semibold shadow-[0_0_28px_-4px_var(--accent)]")}>
            {visual.hub}
          </span>
          <Connector />
          <div className="flex flex-col gap-1.5">
            {visual.backends.map((b) => (
              <span key={b} className={cn(box, "text-left")}>
                {b}
              </span>
            ))}
          </div>
        </div>
      </BannerFrame>
    )
  }

  if (visual.kind === "browser") {
    return (
      <BannerFrame hue={hue}>
        <div className="w-[86%] max-w-sm overflow-hidden rounded-lg border border-(--accent)/40 bg-background/80 shadow-[0_12px_40px_-10px_var(--accent)] backdrop-blur transition-transform duration-300 group-hover:-translate-y-1">
          <div className="flex items-center gap-2 border-b border-(--accent)/20 px-2.5 py-1.5">
            <span className="flex gap-1">
              <span className="size-1.5 rounded-full bg-red-400/80" />
              <span className="size-1.5 rounded-full bg-amber-400/80" />
              <span className="size-1.5 rounded-full bg-emerald-400/80" />
            </span>
            <span className="flex flex-1 items-center justify-center gap-1 rounded bg-muted/70 px-2 py-0.5 text-[10px] text-muted-foreground">
              <Lock className="size-2.5" /> {visual.url}
            </span>
          </div>
          <div className="flex flex-col gap-2 p-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-1/3 rounded-full bg-(--accent)/50" />
              <span className="h-2 flex-1 rounded-full bg-muted" />
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {visual.metrics.map((m) => (
                <div key={m.label} className="rounded-md border border-success/30 bg-success/10 px-1 py-1.5 text-center">
                  <p className="text-sm leading-none font-bold text-success">{m.value}</p>
                  <p className="mt-1 text-[9px] leading-none text-muted-foreground">{m.label}</p>
                </div>
              ))}
            </div>
            <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <CircleCheck className="size-3 text-success" /> Core Web Vitals passed
            </p>
          </div>
        </div>
      </BannerFrame>
    )
  }

  return (
    <BannerFrame hue={hue} watermark={visual.icon}>
      <div className="relative">
        {/* orbit rings */}
        <span className="absolute top-1/2 left-1/2 size-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-(--accent)/25" />
        <span className="absolute top-1/2 left-1/2 size-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-(--accent)/15" />
        <span className="absolute top-1/2 left-1/2 size-1.5 -translate-y-1/2 translate-x-15 rounded-full bg-(--accent) shadow-[0_0_10px_var(--accent)]" />
        <span className="relative grid size-20 place-items-center rounded-2xl border border-(--accent)/40 bg-linear-to-br from-background/80 to-background/40 shadow-[0_8px_40px_-6px_var(--accent)] backdrop-blur transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
          <ContentIcon name={visual.icon} className="size-10 text-(--accent) drop-shadow-[0_0_12px_var(--accent)]" />
        </span>
      </div>
    </BannerFrame>
  )
}
