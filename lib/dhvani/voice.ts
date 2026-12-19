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

export function pickFemaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"))
  for (const pattern of FEMALE_VOICES) {
    const match = english.find((v) => pattern.test(v.name))
    if (match) return match
  }
  return english[0] ?? voices[0] ?? null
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

export function speak(text: string, voice: SpeechSynthesisVoice | null, handlers: SpeakHandlers = {}) {
  if (typeof speechSynthesis === "undefined") {
    handlers.onEnd?.()
    return
  }
  speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  if (voice) {
    utterance.voice = voice
    utterance.lang = voice.lang
  }
  utterance.rate = 1.02
  utterance.pitch = 1.05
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

export function createRecognition(): Recognition | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  if (!Ctor) return null
  const r = new Ctor()
  r.lang = navigator.language?.toLowerCase().startsWith("en") ? navigator.language : "en-US"
  r.interimResults = true
  r.continuous = false
  r.maxAlternatives = 1
  return r
}
