// Speech in and out with the browser's own Web Speech API: nothing to download, $0.
// Speech recognition in Chrome sends audio to the browser's speech service; synthesis is local.

/** Female English voices that ship with common browsers and OSes, best first. */
const FEMALE_VOICES = [
  /Microsoft (Ava|Emma|Jenny|Aria|Sonia|Libby|Natasha|Neerja)/i,
  /Google US English/i,
  /Google UK English Female/i,
  /^Samantha/i,
  /^(Ava|Allison|Susan|Zoe|Karen|Moira|Tessa|Serena|Fiona|Victoria|Veena|Kate)\b/i,
  /Microsoft Zira/i,
  /female/i,
]

/** Male system voices. Dhvani must never fall back to one of these. */
const MALE_VOICES =
  /\b(male|david|mark|guy|ravi|prabhat|daniel|alex|fred|george|james|ryan|christopher|eric|roger|steffan|brian|andrew|thomas|aaron|arthur|oliver|rishi|tom|lee|google uk english male)\b/i

export function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"))
  for (const pattern of FEMALE_VOICES) {
    const match = english.find((v) => pattern.test(v.name) && !MALE_VOICES.test(v.name))
    if (match) return match
  }
  // Unknown names: any English voice that is not a known male one, then any non-male voice.
  return english.find((v) => !MALE_VOICES.test(v.name)) ?? voices.find((v) => !MALE_VOICES.test(v.name)) ?? null
}

/** Voices load asynchronously in Chrome; waits up to a second for the list. */
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof speechSynthesis === "undefined") return Promise.resolve([])
  const now = speechSynthesis.getVoices()
  if (now.length) return Promise.resolve(now)
  return new Promise((resolve) => {
    const done = () => resolve(speechSynthesis.getVoices())
    speechSynthesis.addEventListener("voiceschanged", done, { once: true })
    setTimeout(done, 1000)
  })
}

export type SpeakHandlers = { onWord?: () => void; onEnd?: () => void }

/** Speaks text. With `queue`, waits for what is already being said instead of cutting it off. */
export function speak(text: string, voice: SpeechSynthesisVoice | null, handlers: SpeakHandlers = {}, queue = false) {
  if (typeof speechSynthesis === "undefined") {
    handlers.onEnd?.()
    return
  }
  if (!queue) speechSynthesis.cancel()
  // Voices can still be loading on the first sentence; without an explicit voice the browser
  // uses its default, which on Windows is the male "Microsoft David".
  voice ??= pickFemaleVoice(speechSynthesis.getVoices())
  const utterance = new SpeechSynthesisUtterance(text)
  if (voice) {
    utterance.voice = voice
    utterance.lang = voice.lang
  }
  utterance.rate = 1.02
  // No female voice on this device at all: raise the pitch of whatever is there.
  utterance.pitch = voice ? 1.05 : 1.35
  utterance.onboundary = () => handlers.onWord?.()
  utterance.onend = () => handlers.onEnd?.()
  utterance.onerror = () => handlers.onEnd?.()
  speechSynthesis.speak(utterance)
}

type RecognitionResultEvent = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }

export type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: RecognitionResultEvent) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

/**
 * iPhone and iPad (iPadOS reports itself as a Mac with touch). Safari there asks for the mic
 * again for every new listener and goes deaf when a second mic stream is open at the same time,
 * so Dhvani uses one listener and no level meter on these devices.
 */
export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
}

export function createRecognition(processLocally = false): Recognition | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Ctor) return null
  const r = new Ctor()
  r.lang = recognitionLang()
  if (processLocally) (r as Recognition & { processLocally?: boolean }).processLocally = true
  r.interimResults = true
  r.continuous = false
  r.maxAlternatives = 1
  return r
}

type SpeechRecognitionStatic = {
  available?: (o: { langs: string[]; processLocally?: boolean }) => Promise<"available" | "downloadable" | "downloading" | "unavailable">
  install?: (o: { langs: string[]; processLocally?: boolean }) => Promise<boolean>
}

function recognitionClass(): SpeechRecognitionStatic | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionStatic; webkitSpeechRecognition?: SpeechRecognitionStatic }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const recognitionLang = () =>
  typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("en") ? navigator.language : "en-US"

/**
 * Where listening happens. "device": Chrome's on-device model (processLocally), no audio leaves
 * the computer. "downloadable": the on-device pack can be installed. "cloud": the browser's
 * speech service (Google in Chrome). "none": this browser can't listen.
 */
export type MicMode = "device" | "downloadable" | "downloading" | "cloud" | "none"

export async function micMode(): Promise<MicMode> {
  const SR = recognitionClass()
  if (!SR) return "none"
  if (!SR.available) return "cloud"
  try {
    const status = await SR.available({ langs: [recognitionLang()], processLocally: true })
    return status === "available" ? "device" : status === "unavailable" ? "cloud" : status
  } catch {
    return "cloud"
  }
}

/** Downloads Chrome's on-device speech pack. Must run from a tap. */
export async function installOnDeviceMic(): Promise<boolean> {
  const SR = recognitionClass()
  if (!SR?.install) return false
  return SR.install({ langs: [recognitionLang()], processLocally: true }).catch(() => false)
}

/** Live microphone loudness (0..1) for the line while Dhvani listens. Returns a stop function. */
export async function watchMicLevel(onLevel: (level: number) => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 512
  ctx.createMediaStreamSource(stream).connect(analyser)
  const data = new Uint8Array(analyser.fftSize)
  let frame = 0
  const tick = () => {
    analyser.getByteTimeDomainData(data)
    let sum = 0
    for (const v of data) sum += ((v - 128) / 128) ** 2
    onLevel(Math.min(1, Math.sqrt(sum / data.length) * 6))
    frame = requestAnimationFrame(tick)
  }
  tick()
  return () => {
    cancelAnimationFrame(frame)
    stream.getTracks().forEach((t) => t.stop())
    ctx.close().catch(() => {})
  }
}
