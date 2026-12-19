"use client"

import { useEffect, useRef } from "react"

// The shirorekha (the top line of Hindi writing) as a live sound wave. Flat at the edges,
// moving in the middle. `level` (0..1) is read every frame, so callers can push audio energy
// into it without re-rendering.

export type LineMode = "idle" | "listening" | "thinking" | "speaking"

export const LIME = "#C6F432"

export function VoiceLine({ mode, level }: { mode: LineMode; level: React.RefObject<number> }) {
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

      const m = modeRef.current
      const base = m === "idle" ? 0.06 : m === "thinking" ? 0.12 : m === "listening" ? 0.1 : 0.18
      const target = Math.min(1, base + (level.current ?? 0))
      amp += (target - amp) * 0.12
      level.current = (level.current ?? 0) * 0.9 // decay pushed energy
      t += reduceMotion ? 0.004 : m === "thinking" ? 0.09 : 0.05

      const mid = h / 2
      const maxH = h * 0.42

      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      ctx.shadowColor = LIME
      // Three strands: one bright, two faint echoes.
      const strands = [
        { alpha: 1, width: 3, phase: 0, freq: 1 },
        { alpha: 0.35, width: 2, phase: 1.7, freq: 1.6 },
        { alpha: 0.18, width: 1.5, phase: 3.1, freq: 2.3 },
      ]
      for (const s of strands) {
        ctx.beginPath()
        for (let x = 0; x <= w; x += 2) {
          const u = x / w
          // Envelope: flat at both ends like the shirorekha, alive in the middle.
          const env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.12) / 0.76))), 2)
          const wave =
            Math.sin(u * 18 * s.freq + t * 3 + s.phase) * 0.6 +
            Math.sin(u * 7 * s.freq - t * 2 + s.phase) * 0.4 +
            (m === "thinking" ? Math.sin(u * 40 - t * 8) * 0.15 : 0)
          const y = mid + wave * env * amp * maxH
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.globalAlpha = s.alpha
        ctx.strokeStyle = LIME
        ctx.lineWidth = s.width
        ctx.shadowBlur = s.alpha === 1 ? 18 : 0
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [level])

  return <canvas ref={canvasRef} aria-hidden className="h-full w-full" />
}
