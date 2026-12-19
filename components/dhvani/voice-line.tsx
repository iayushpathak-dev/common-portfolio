"use client"

import { useEffect, useRef } from "react"

// The Dhvani mark, alive: ध्वनि is drawn in Devanagari and its shirorekha (the bar every Hindi
// word hangs from) runs out of the letters and becomes Dhvani's voice, a lime wave that moves
// with her. `level` (0..1) is read every frame, so callers push audio energy in without
// re-rendering.

export type LineMode = "idle" | "listening" | "thinking" | "speaking"

export const LIME = "#C6F432"
const BONE = "#EDEDE6"
const WORD = "ध्वनि"

type Bar = { y: number; thickness: number; width: number }

/** Finds where the shirorekha sits in the word: the pixel row that is filled the widest. */
function measureBar(font: string, size: number): Bar {
  const c = document.createElement("canvas")
  const w = Math.ceil(size * 3)
  const h = Math.ceil(size * 2)
  c.width = w
  c.height = h
  const ctx = c.getContext("2d", { willReadFrequently: true })
  if (!ctx) return { y: -size * 0.68, thickness: size * 0.07, width: size * 2 }
  ctx.font = `700 ${size}px ${font}`
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = "#fff"
  const baseline = Math.round(size * 1.3)
  ctx.fillText(WORD, 0, baseline)
  const data = ctx.getImageData(0, 0, w, h).data
  const counts: number[] = []
  for (let y = 0; y < h; y++) {
    let n = 0
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 128) n++
    counts.push(n)
  }
  const max = Math.max(...counts)
  const rows = counts.flatMap((n, y) => (n > max * 0.85 ? [y] : []))
  const top = rows[0] ?? baseline - size * 0.7
  const bottom = rows.at(-1) ?? top + size * 0.07
  return { y: (top + bottom) / 2 - baseline, thickness: Math.max(2, bottom - top + 1), width: ctx.measureText(WORD).width }
}

/** With `font`, the line grows out of the word ध्वनि; without it, it is the bare line. */
export function VoiceLine({ mode, level, font }: { mode: LineMode; level: React.RefObject<number>; font?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const modeRef = useRef(mode)

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let frame = 0
    let amp = 0
    let t = 0
    let bar: Bar | null = null
    let barSize = 0
    let fontReady = !font
    // The one entrance: the bar runs out of the word to the edge of the screen.
    let grow = reduceMotion ? 1 : 0
    if (font) {
      // Load just the real face: the generated fallback in the list can fail and reject.
      const ready = () => {
        fontReady = true
        bar = null
      }
      document.fonts.load(`700 100px ${font.split(",")[0]}`, WORD).then(ready, ready)
    }

    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // The word: big on phones, capped on wide screens.
      const size = Math.round(Math.min(w * 0.23, h * 0.62, 168))
      if (!bar || barSize !== size) {
        bar = font ? measureBar(font, size) : { y: 0, thickness: 3, width: 0 }
        barSize = size
      }
      const padX = font ? (w < 640 ? 20 : 48) : 0
      const mid = Math.round(font ? h * 0.42 : h / 2)

      if (font) {
        ctx.font = `700 ${size}px ${font}`
        ctx.textBaseline = "alphabetic"
        ctx.fillStyle = BONE
        ctx.globalAlpha = fontReady ? 1 : 0
        ctx.fillText(WORD, padX, mid - bar.y)
        ctx.globalAlpha = 1
      }

      const m = modeRef.current
      const base = m === "idle" ? 0.05 : m === "thinking" ? 0.14 : m === "listening" ? 0.12 : 0.2
      const target = Math.min(1, base + (level.current ?? 0))
      amp += (target - amp) * 0.12
      level.current = (level.current ?? 0) * 0.9 // decay pushed energy
      t += reduceMotion ? 0.004 : m === "thinking" ? 0.09 : 0.05
      grow = Math.min(1, grow + (fontReady ? 0.018 : 0))
      const eased = 1 - Math.pow(1 - grow, 3)

      // The bar leaves the last letter a touch inside it, so word and wave are one stroke.
      const x0 = font ? padX + bar.width - bar.thickness : 0
      const x1 = x0 + (w - x0) * eased
      const span = Math.max(1, w - x0)
      const maxH = Math.min(h * 0.4, mid - 4)

      const strands = [
        { alpha: 1, width: bar.thickness, phase: 0, freq: 1 },
        { alpha: 0.32, width: Math.max(1.5, bar.thickness * 0.35), phase: 1.7, freq: 1.6 },
        { alpha: 0.16, width: Math.max(1, bar.thickness * 0.25), phase: 3.1, freq: 2.3 },
      ]
      ctx.lineCap = "butt"
      ctx.lineJoin = "round"
      for (const s of strands) {
        ctx.beginPath()
        for (let x = x0; x <= x1; x += 2) {
          const u = (x - x0) / span
          // Flat where it leaves the word, alive in the middle, settling again at the edge.
          const env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.05) / 0.95))), 1.6)
          const wave =
            Math.sin(u * 16 * s.freq + t * 3 + s.phase) * 0.6 +
            Math.sin(u * 6 * s.freq - t * 2 + s.phase) * 0.4 +
            (m === "thinking" ? Math.sin(u * 40 - t * 8) * 0.15 : 0)
          const y = mid + wave * env * amp * maxH
          if (x === x0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        // Bone where it leaves the letters, lime once it becomes her voice.
        const grad = ctx.createLinearGradient(x0, 0, x0 + Math.min(120, span * 0.3), 0)
        grad.addColorStop(0, BONE)
        grad.addColorStop(1, LIME)
        ctx.globalAlpha = s.alpha
        ctx.strokeStyle = s.alpha === 1 && font ? grad : LIME
        ctx.lineWidth = s.width
        ctx.shadowColor = LIME
        ctx.shadowBlur = s.alpha === 1 && m !== "idle" ? 16 : 0
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [level, font])

  return <canvas ref={canvasRef} aria-hidden className="h-full w-full" />
}
