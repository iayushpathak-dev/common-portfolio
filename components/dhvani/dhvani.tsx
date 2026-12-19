"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { LIME, VoiceLine, type LineMode } from "@/components/dhvani/voice-line"
import { canRunBrowserLlm, DHVANI_MODEL, forgetEngine, isModelCached, streamAnswer, loadEngine } from "@/lib/dhvani/llm"
import { buildIndex, extractiveAnswer, I_DONT_KNOW, isAnswerable, isListAnswer, search, smallTalk } from "@/lib/dhvani/retrieve"
import type { DhvaniKnowledge } from "@/lib/dhvani/types"
import {
  createRecognition,
  installOnDeviceMic,
  loadVoices,
  micMode as detectMicMode,
  pickFemaleVoice,
  speak,
  watchMicLevel,
  type MicMode,
  type Recognition,
} from "@/lib/dhvani/voice"
import type { MLCEngine } from "@mlc-ai/web-llm"

type Status = "intro" | "idle" | "listening" | "thinking" | "speaking"
type Engine =
  | { state: "checking" }
  | { state: "unsupported" }
  | { state: "available" }
  | { state: "loading"; progress: number; text: string }
  | { state: "ready"; engine: MLCEngine }
  | { state: "error"; message: string }

const INTRO = "I don't have a logo. I only have a voice. Ask me anything about Ayush's work."
const SUGGESTIONS = ["Why don't you have a logo?", "What projects has Ayush built?", "Where does he work?", "What's the weather today?"]

export function Dhvani() {
  const [status, setStatus] = useState<Status>("intro")
  const [knowledge, setKnowledge] = useState<DhvaniKnowledge | null>(null)
  const [engine, setEngine] = useState<Engine>({ state: "checking" })
  const [heard, setHeard] = useState("")
  const [said, setSaid] = useState("")
  const [typed, setTyped] = useState("")
  const [canListen, setCanListen] = useState(true)
  const [mic, setMic] = useState<MicMode>("cloud")
  const stopMicLevel = useRef<(() => void) | null>(null)
  const level = useRef(0)
  const voice = useRef<SpeechSynthesisVoice | null>(null)
  const recognition = useRef<Recognition | null>(null)
  const engineRef = useRef<MLCEngine | null>(null)

  const index = useMemo(() => (knowledge ? buildIndex(knowledge.chunks) : null), [knowledge])

  const startEngine = useCallback(() => {
    setEngine({ state: "loading", progress: 0, text: "Starting" })
    loadEngine((p) => setEngine({ state: "loading", progress: p.progress, text: p.text }))
      .then((e) => {
        engineRef.current = e
        setEngine({ state: "ready", engine: e })
      })
      .catch((err: unknown) => setEngine({ state: "error", message: err instanceof Error ? err.message : String(err) }))
  }, [])

  useEffect(() => {
    fetch("/lets-talk/knowledge.json")
      .then((r) => r.json() as Promise<DhvaniKnowledge>)
      .then(setKnowledge)
      .catch(() => setKnowledge({ updatedAt: "", counts: { projects: 0, articles: 0, documents: 0, chunks: 0 }, chunks: [] }))
    loadVoices().then((v) => {
      voice.current = pickFemaleVoice(v)
    })
    ;(async () => {
      // ?type shows the text box instead of the mic, for demos in noisy rooms.
      setCanListen(createRecognition() !== null && !new URLSearchParams(location.search).has("type"))
      setMic(await detectMicMode())
      if (!(await canRunBrowserLlm())) return setEngine({ state: "unsupported" })
      setEngine({ state: "available" })
      // Already downloaded on an earlier visit: load from cache, no prompt needed.
      if (await isModelCached()) startEngine()
    })()
  }, [startEngine])

  const say = useCallback((text: string) => {
    setSaid(text)
    setStatus("speaking")
    speak(text, voice.current, {
      onWord: () => {
        level.current = 0.55 + Math.random() * 0.45
      },
      onEnd: () => setStatus("idle"),
    })
  }, [])

  const ask = useCallback(
    async (question: string) => {
      const q = question.trim()
      if (!q) return
      speechSynthesis?.cancel()
      setHeard(q)
      setSaid("")
      const chat = smallTalk(q)
      if (chat) return say(chat)
      if (!index) return say("Give me a second, I'm still reading Ayush's portfolio.")

      setStatus("thinking")
      const result = search(index, q)
      console.info("[dhvani] retrieved", {
        question: q,
        coverage: Number(result.coverage.toFixed(2)),
        answerable: isAnswerable(result),
        chunks: result.results.map((r) => `${r.chunk.id} (${r.score.toFixed(1)})`),
      })
      if (!isAnswerable(result)) return say(I_DONT_KNOW)

      const llm = engineRef.current
      // Lists of projects and articles come straight from the data: a small model blurs them.
      if (!llm || isListAnswer(result)) return say(extractiveAnswer(index, result))
      try {
        // Each checked sentence is spoken as soon as it is complete; the status stays
        // "speaking" until the last queued sentence has been said.
        let pending = 0
        let streaming = true
        const finish = () => {
          if (!streaming && pending === 0) setStatus("idle")
        }
        const answer = await streamAnswer(llm, q, result, (sentence) => {
          setSaid((prev) => `${prev} ${sentence}`.trim())
          setStatus("speaking")
          pending++
          speak(
            sentence,
            voice.current,
            {
              onWord: () => {
                level.current = 0.55 + Math.random() * 0.45
              },
              onEnd: () => {
                pending--
                finish()
              },
            },
            true,
          )
        })
        streaming = false
        console.info("[dhvani] llm", { model: DHVANI_MODEL.id, ...answer, speed: await llm.runtimeStatsText().catch(() => "") })
        if (answer.spoken.length === 0) {
          // Nothing passed: "I don't know" from the model, or a made-up first sentence.
          return say(answer.dontKnow ? I_DONT_KNOW : extractiveAnswer(index, result))
        }
        finish()
      } catch (err) {
        // A lost GPU (out of memory, driver reset) kills the engine for good: drop to instant mode.
        console.warn("[dhvani] llm failed, answering from the chunk", err)
        engineRef.current = null
        forgetEngine()
        setEngine({ state: "error", message: err instanceof Error ? err.message : String(err) })
        say(extractiveAnswer(index, result))
      }
    },
    [index, say],
  )

  const listen = useCallback(() => {
    speechSynthesis?.cancel()
    if (status === "listening") {
      recognition.current?.stop()
      return
    }
    // First tap with an installable on-device pack: start the download, use the cloud this time.
    if (mic === "downloadable") {
      setMic("downloading")
      installOnDeviceMic().then((ok) => setMic(ok ? "device" : "cloud"))
    }
    const r = createRecognition(mic === "device")
    if (!r) return setCanListen(false)
    recognition.current = r
    let finalText = ""
    r.onresult = (e) => {
      let interim = ""
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText += text
        else interim += text
      }
      setHeard(finalText || interim)
      level.current = Math.max(level.current ?? 0, 0.3) // in case the mic level isn't available
    }
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setCanListen(false)
      // The on-device pack went missing: fall back to the browser's speech service.
      if (e.error === "language-not-supported" && mic === "device") setMic("cloud")
    }
    r.onend = () => {
      stopMicLevel.current?.()
      stopMicLevel.current = null
      if (finalText.trim()) ask(finalText)
      else setStatus((s) => (s === "listening" ? "idle" : s))
    }
    setHeard("")
    setSaid("")
    setStatus("listening")
    r.start()
    // The line follows the real loudness of your voice while Dhvani listens.
    watchMicLevel((v) => {
      level.current = Math.max(level.current ?? 0, v)
    })
      .then((stop) => {
        if (recognition.current === r && stopMicLevel.current === null) stopMicLevel.current = stop
        else stop()
      })
      .catch(() => {})
  }, [ask, mic, status])

  const begin = useCallback(() => {
    if (status !== "intro") return
    say(INTRO)
  }, [say, status])

  // Space bar = push to talk on desktop.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement)?.tagName === "INPUT") return
      e.preventDefault()
      if (status === "intro") begin()
      else if (canListen && status !== "thinking") listen()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [begin, canListen, listen, status])

  const lineMode: LineMode = status === "intro" ? "idle" : status

  return (
    <main
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-black text-white select-none"
      onClick={status === "intro" ? begin : undefined}
    >
      <header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <div>
          <p className="text-2xl leading-none font-semibold tracking-tight" lang="hi">
            ध्वनि
          </p>
          <p className="mt-1.5 text-xs text-white/50">Ayush Pathak&apos;s voice</p>
        </div>
        <Link href="/" className="text-xs text-white/50 underline-offset-4 hover:text-white hover:underline" onClick={(e) => e.stopPropagation()}>
          Portfolio
        </Link>
      </header>

      <section className="relative flex flex-1 flex-col items-center justify-center px-4">
        <div className="h-40 w-full sm:h-56">
          <VoiceLine mode={lineMode} level={level} />
        </div>
        <p className="mt-2 h-5 font-mono text-[11px] tracking-[0.2em] text-white/40 uppercase" aria-live="polite">
          {status === "intro" ? "Tap anywhere to start" : status === "idle" ? "" : status}
        </p>
        <div className="mt-6 min-h-24 w-full max-w-xl text-center">
          {heard && <p className="text-sm text-white/45">&ldquo;{heard}&rdquo;</p>}
          {said && (
            <p className="mt-3 text-lg leading-snug text-white sm:text-xl" aria-live="polite">
              {said}
            </p>
          )}
        </div>
      </section>

      {status !== "intro" && (
        <footer className="flex flex-col items-center gap-4 px-5 pb-6 sm:pb-8" onClick={(e) => e.stopPropagation()}>
          <div className="flex max-w-xl flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={status === "thinking" || status === "listening"}
                onClick={() => ask(s)}
                className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/70 transition hover:border-white/40 hover:text-white disabled:opacity-40"
              >
                {s}
              </button>
            ))}
          </div>

          {canListen ? (
            <button
              type="button"
              onClick={listen}
              disabled={status === "thinking"}
              className="min-w-56 rounded-md px-6 py-3 text-sm font-semibold text-black transition disabled:opacity-50"
              style={{ backgroundColor: LIME }}
            >
              {status === "listening" ? "Listening, tap to stop" : status === "speaking" ? "Tap to interrupt" : "Tap to talk"}
            </button>
          ) : (
            <form
              className="flex w-full max-w-md gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                ask(typed)
                setTyped("")
              }}
            >
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="Type a question for Dhvani"
                className="flex-1 rounded-md border border-white/20 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-white/50 focus:outline-none"
              />
              <button type="submit" className="rounded-md px-4 text-sm font-semibold text-black" style={{ backgroundColor: LIME }}>
                Ask
              </button>
            </form>
          )}

          <ModeBadge engine={engine} knowledge={knowledge} mic={canListen ? mic : "none"} onLoad={startEngine} />
        </footer>
      )}
    </main>
  )
}

const MIC_LABEL: Record<MicMode, string> = {
  device: "Mic: on-device, your voice never leaves this computer.",
  downloadable: "Mic: browser speech service. Tap to talk once to install the on-device mic.",
  downloading: "Mic: installing the on-device speech pack.",
  cloud: "Mic: browser speech service (online).",
  none: "",
}

function ModeBadge({
  engine,
  knowledge,
  mic,
  onLoad,
}: {
  engine: Engine
  knowledge: DhvaniKnowledge | null
  mic: MicMode
  onLoad: () => void
}) {
  const counts = knowledge?.counts
  const data = counts ? `${counts.projects} projects, ${counts.articles} articles, ${counts.chunks} chunks` : "Loading portfolio"
  let mode: React.ReactNode
  switch (engine.state) {
    case "ready":
      mode = <span style={{ color: LIME }}>Browser LLM: {DHVANI_MODEL.label} on your GPU</span>
      break
    case "loading":
      mode = (
        <span>
          {engine.text === "Warming up" ? `Warming up ${DHVANI_MODEL.label}` : `Loading ${DHVANI_MODEL.label}: ${Math.round(engine.progress * 100)}%`}
          <span className="mx-auto mt-1.5 block h-px w-48 bg-white/15">
            <span className="block h-px transition-all" style={{ width: `${Math.round(engine.progress * 100)}%`, backgroundColor: LIME }} />
          </span>
        </span>
      )
      break
    case "available":
      mode = (
        <span>
          Instant mode.{" "}
          <button type="button" onClick={onLoad} className="underline underline-offset-4 hover:text-white">
            Load the browser LLM ({DHVANI_MODEL.downloadLabel}, one time)
          </button>
        </span>
      )
      break
    case "error":
      mode = <span title={engine.message}>Instant mode (the browser LLM could not start here)</span>
      break
    default:
      mode = <span>Instant mode</span>
  }
  return (
    <p className="max-w-xl text-center font-mono text-[10px] leading-relaxed text-white/40">
      {mode}
      <br />
      Runs in your browser. No server, $0. Knows only {data}.
      {mic !== "none" && (
        <>
          <br />
          {MIC_LABEL[mic]}
        </>
      )}
    </p>
  )
}
