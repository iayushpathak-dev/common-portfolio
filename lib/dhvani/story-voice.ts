import { isIOS, speak } from "@/lib/dhvani/voice"

// Plays Dhvani's recorded voice: MP3s made once in ElevenLabs and served as static files, so
// speaking costs nothing. The line follows the real loudness of the recording. If a file can't
// play (offline, autoplay blocked), the browser's own voice says the same words instead.

type Handlers = {
  onLevel?: (v: number) => void
  /** Which recording is playing and how far through it (0..1), for word-by-word captions. */
  onProgress?: (part: number, done: number) => void
  onEnd?: () => void
}

/** Reports playback position every frame while the audio plays. */
function track(audio: HTMLAudioElement, part: number, onProgress?: Handlers["onProgress"]) {
  if (!onProgress) return () => {}
  let frame = 0
  const tick = () => {
    if (audio.duration > 0 && Number.isFinite(audio.duration)) onProgress(part, Math.min(1, audio.currentTime / audio.duration))
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}

let generation = 0
let current: HTMLAudioElement | null = null
// One player for every recording. iOS only lets a page play sound from an element that was
// started by a tap, so this one is unlocked on the first tap and reused after that, even when
// Dhvani answers a spoken question with no tap at all.
let player: HTMLAudioElement | null = null
let unlocked = false
let stopCurrentMeter: () => void = () => {}
const getPlayer = () => (player ??= new Audio())
// 0.1 s of silence, played once inside the first tap.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="

/**
 * iOS 17+: "playback" plays through the speaker even with the silent switch on, and after the
 * mic was used ("auto" can leave sound in quiet call mode). Listening switches it back.
 */
export function setAudioSession(type: "playback" | "play-and-record" | "auto") {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) {
    try {
      session.type = type
    } catch {}
  }
}

/** Call from a tap: lets Dhvani speak later without one (needed on iPhone). */
export function unlockVoice() {
  if (unlocked || typeof Audio === "undefined") return
  unlocked = true
  const audio = getPlayer()
  audio.src = SILENCE
  audio.play().catch(() => {})
  if (typeof speechSynthesis !== "undefined") speechSynthesis.speak(new SpeechSynthesisUtterance(""))
}

/** On iOS the Web Audio meter can mute the recording, so the line follows a gentle pulse there. */
function pulse(audio: HTMLAudioElement, onLevel?: (v: number) => void) {
  if (!onLevel) return () => {}
  const t = setInterval(() => {
    if (!audio.paused) onLevel(0.35 + Math.random() * 0.45)
  }, 90)
  return () => clearInterval(t)
}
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

function playOne(src: string, text: string, part: number, gen: number, handlers: Handlers) {
  return new Promise<void>((resolve) => {
    if (gen !== generation) return resolve()
    const audio = getPlayer()
    setAudioSession("playback")
    audio.src = src
    current = audio
    handlers.onProgress?.(part, 0)
    const stopLevel = isIOS() ? pulse(audio, handlers.onLevel) : meter(audio, handlers.onLevel)
    const stopTrack = track(audio, part, handlers.onProgress)
    const stopMeter = () => {
      stopLevel()
      stopTrack()
    }
    stopCurrentMeter = stopMeter
    let fellBack = false
    const done = () => {
      if (gen === generation) handlers.onProgress?.(part, 1)
      // An interrupted play also lands here; the shared player then belongs to the new one.
      if (gen === generation) {
        audio.onended = null
        audio.onerror = null
      }
      stopMeter()
      if (current === audio) current = null
      resolve()
    }
    const fallback = () => {
      if (fellBack || gen !== generation) return done()
      fellBack = true
      audio.onended = null
      audio.onerror = null
      stopMeter()
      console.info("[dhvani] recording failed, using the browser voice", src)
      handlers.onProgress?.(part, 1) // the browser voice has no timing: show the whole part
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
  stopCurrentMeter()
  stopCurrentMeter = () => {}
  current?.pause()
  current = null
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel()
}

/** Plays the recordings in order, with their texts as the fallback. Interrupts anything playing. */
export function playVoice(srcs: string[], texts: string[], handlers: Handlers = {}) {
  stopVoice()
  const gen = generation
  ;(async () => {
    for (let i = 0; i < srcs.length && gen === generation; i++) await playOne(srcs[i], texts[i] ?? "", i, gen, handlers)
    if (gen === generation) handlers.onEnd?.()
  })()
}

/** Downloads the short fixed lines early, so "Yes?" and "I don't know" play instantly. */
export function preloadVoice(srcs: string[]) {
  for (const src of srcs) void fetch(src).catch(() => {})
}
