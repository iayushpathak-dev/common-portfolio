import { speak } from "@/lib/dhvani/voice"

// Plays Dhvani's recorded voice: MP3s made once in ElevenLabs and served as static files, so
// speaking costs nothing. The line follows the real loudness of the recording. If a file can't
// play (offline, autoplay blocked), the browser's own voice says the same words instead.

type Handlers = { onLevel?: (v: number) => void; onEnd?: () => void }

let generation = 0
let current: HTMLAudioElement | null = null
let ctx: AudioContext | null = null
const sources = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>()

function meter(audio: HTMLAudioElement, onLevel?: (v: number) => void) {
  if (!onLevel || typeof AudioContext === "undefined") return () => {}
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    let source = sources.get(audio)
    if (!source) {
      source = ctx.createMediaElementSource(audio)
      sources.set(audio, source)
    }
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    source.connect(analyser)
    analyser.connect(ctx.destination)
    const data = new Uint8Array(analyser.fftSize)
    let frame = 0
    const tick = () => {
      analyser.getByteTimeDomainData(data)
      let sum = 0
      for (const v of data) sum += ((v - 128) / 128) ** 2
      onLevel(Math.min(1, Math.sqrt(sum / data.length) * 4))
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => {
      cancelAnimationFrame(frame)
      analyser.disconnect()
    }
  } catch {
    return () => {}
  }
}

function playOne(src: string, text: string, gen: number, handlers: Handlers) {
  return new Promise<void>((resolve) => {
    if (gen !== generation) return resolve()
    const audio = new Audio(src)
    current = audio
    const stopMeter = meter(audio, handlers.onLevel)
    let fellBack = false
    const done = () => {
      stopMeter()
      if (current === audio) current = null
      resolve()
    }
    const fallback = () => {
      if (fellBack || gen !== generation) return done()
      fellBack = true
      stopMeter()
      console.info("[dhvani] recording failed, using the browser voice", src)
      speak(text, null, { onWord: () => handlers.onLevel?.(0.55 + Math.random() * 0.45), onEnd: done })
    }
    audio.onended = done
    audio.onerror = fallback
    audio.play().catch(fallback)
  })
}

/** Stops whatever Dhvani is saying. */
export function stopVoice() {
  generation++
  current?.pause()
  current = null
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel()
}

/** Plays the recordings in order, with their texts as the fallback. Interrupts anything playing. */
export function playVoice(srcs: string[], texts: string[], handlers: Handlers = {}) {
  stopVoice()
  const gen = generation
  ;(async () => {
    for (let i = 0; i < srcs.length && gen === generation; i++) await playOne(srcs[i], texts[i] ?? "", gen, handlers)
    if (gen === generation) handlers.onEnd?.()
  })()
}

/** Downloads the short fixed lines early, so "Yes?" and "I don't know" play instantly. */
export function preloadVoice(srcs: string[]) {
  for (const src of srcs) void fetch(src).catch(() => {})
}
