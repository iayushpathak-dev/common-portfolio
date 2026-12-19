"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { LIME, VoiceLine, type LineMode } from "@/components/dhvani/voice-line"
import { canRunBrowserLlm, DHVANI_MODEL, forgetEngine, isModelCached, streamAnswer, loadEngine } from "@/lib/dhvani/llm"
import { buildIndex, directAnswer, extractiveAnswer, I_DONT_KNOW, isAnswerable, isListAnswer, search, smallTalk } from "@/lib/dhvani/retrieve"
import type { DhvaniKnowledge } from "@/lib/dhvani/types"
import { findWake, isGoodbye, isQuestion } from "@/lib/dhvani/wake"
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
const WOKE = "Yes?"
const BYE = "Okay. Say Hello Dhvani when you need me."
// What recruiters and visitors ask first.
const SUGGESTIONS = ["Who is Ayush?", "What has he built?", "Is he open to work?", "Does he know Next.js?"]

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
  // Hands-free: a background listener waits for "Hello Dhvani" whenever Dhvani is idle.
  const [handsFree, setHandsFree] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const handsFreeRef = useRef(false)
  const wakeRef = useRef<Recognition | null>(null)
  // In a conversation: after "Hello Dhvani" once, every answer is followed by listening for the
  // next question, with no wake word, until a silence or "bye".
  const convoRef = useRef(false)
  const [inConvo, setInConvo] = useState(false)
  const silentRef = useRef(0)
  const setConvo = (on: boolean) => {
    if (!on) silentRef.current = 0
    convoRef.current = on
    setInConvo(on)
  }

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
      if (handsFreeRef.current) {
        if (isGoodbye(q)) {
          setConvo(false)
          return say(BYE)
        }
        setConvo(true)
      }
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
      // Private questions, "does he know X?" and personal questions with no real match skip the model.
      const direct = directAnswer(index, q, result)
      if (direct) return say(direct)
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

  const stopWake = () => {
    const r = wakeRef.current
    if (!r) return
    r.onend = null
    r.onresult = null
    r.abort()
    wakeRef.current = null
    setWaiting(false)
  }

  const listen = useCallback(() => {
    stopWake()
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
      // A follow-up may still start with "Hello Dhvani": drop it and keep the question.
      const wake = findWake(finalText)
      const question = wake.woke ? wake.rest : finalText.trim()
      if (question) {
        silentRef.current = 0
        return ask(question)
      }
      if (wake.woke) return say(WOKE)
      // Chrome stops after ~8 s of silence. Give one more round to think, then end the
      // conversation and go back to waiting for the name.
      if (silentRef.current++ >= 1) setConvo(false)
      setStatus((s) => (s === "listening" ? "idle" : s))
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
  }, [ask, mic, say, status])

  // Asked only once someone starts talking: SpeechRecognition.available() crashed the whole tab
  // in headless Chromium during testing, so it never runs on page load.
  const checkMic = useCallback(() => {
    detectMicMode().then(setMic)
  }, [])

  const begin = useCallback(() => {
    if (status !== "intro") return
    checkMic()
    if (canListen) {
      handsFreeRef.current = true
      setHandsFree(true)
    }
    say(INTRO)
  }, [canListen, checkMic, say, status])

  // Latest callbacks for the long-lived wake listener.
  const askRef = useRef(ask)
  const sayRef = useRef(say)
  const listenRef = useRef(listen)
  const micRef = useRef(mic)
  useEffect(() => {
    askRef.current = ask
    sayRef.current = say
    listenRef.current = listen
    micRef.current = mic
  })

  const startWake = useCallback(() => {
    if (!handsFreeRef.current || wakeRef.current) return
    const r = createRecognition(micRef.current === "device")
    if (!r) return
    r.continuous = true
    wakeRef.current = r
    let handled = false
    r.onresult = (e) => {
      if (handled) return
      let text = ""
      let final = true
      for (let i = 0; i < e.results.length; i++) {
        text += `${e.results[i][0].transcript} `
        if (!e.results[i].isFinal) final = false
      }
      const wake = findWake(text)
      if (!wake.woke || (isQuestion(wake.rest) && !final)) return // wait for the whole question
      handled = true
      stopWake()
      console.info("[dhvani] wake", { heard: text.trim(), question: wake.rest })
      if (isQuestion(wake.rest)) return askRef.current(wake.rest)
      // Just the name: answer, then listen for the question.
      convoRef.current = true
      setInConvo(true)
      setHeard(text.trim())
      sayRef.current(WOKE)
    }
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        handsFreeRef.current = false
        setHandsFree(false)
      }
    }
    // Chrome ends a continuous session after a stretch of silence: start a new one.
    r.onend = () => {
      wakeRef.current = null
      setWaiting(false)
      if (handsFreeRef.current) setTimeout(() => startWakeRef.current(), 400)
    }
    try {
      r.start()
      setWaiting(true)
    } catch {
      wakeRef.current = null
    }
  }, [])
  const startWakeRef = useRef(startWake)

  // Idle again: in a conversation listen for the next question, otherwise wait for the name.
  useEffect(() => {
    if (status !== "idle") return
    // A short pause also lets the browser release the speaker before the mic opens.
    const t = setTimeout(() => {
      if (handsFree && convoRef.current) listenRef.current()
      else if (handsFree) startWake()
    }, 250)
    return () => clearTimeout(t)
  }, [handsFree, startWake, status])

  // Never listen for the name while Dhvani is talking: it would hear itself.
  useEffect(() => {
    if (status === "speaking" || status === "thinking" || status === "listening") stopWake()
  }, [status])

  // Mic already allowed on an earlier visit: skip the tap and wait for "Hello Dhvani" right away.
  useEffect(() => {
    if (!canListen) return
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((p) => {
        if (p.state !== "granted") return
        checkMic()
        handsFreeRef.current = true
        setHandsFree(true)
        setStatus((s) => (s === "intro" ? "idle" : s))
      })
      .catch(() => {})
  }, [canListen, checkMic])

  const toggleHandsFree = () => {
    const next = !handsFreeRef.current
    handsFreeRef.current = next
    setHandsFree(next)
    if (!next) {
      stopWake()
      setConvo(false)
    }
  }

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
          {status === "intro"
            ? "Tap anywhere to start"
            : status === "idle"
              ? waiting
                ? "Say \u201cHello Dhvani\u201d"
                : ""
              : status === "listening" && inConvo
                ? "listening \u00b7 ask anything or say bye"
                : status}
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

          {canListen && (
            <button
              type="button"
              onClick={toggleHandsFree}
              aria-pressed={handsFree}
              title={handsFree ? "Say \u201cHello Dhvani\u201d once, then just keep talking. Tap to turn off." : "Tap to talk without touching anything"}
              className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/60 transition hover:border-white/40 hover:text-white"
            >
              <span className="size-1.5 rounded-full" style={{ backgroundColor: handsFree ? LIME : "rgba(255,255,255,0.3)" }} />
              {handsFree ? "Hands-free on" : "Hands-free off"}
            </button>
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
            Smarter answers: load the AI model ({DHVANI_MODEL.downloadLabel}, once)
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
    <div className="max-w-xl text-center font-mono text-[10px] leading-relaxed text-white/40">
      <p>{mode}</p>
      {/* The technical details stay one tap away, so the screen reads simple for visitors. */}
      <details className="mt-1 [&_summary::-webkit-details-marker]:hidden">
        <summary className="cursor-pointer list-none underline-offset-4 hover:text-white hover:underline">How Dhvani works</summary>
        <p className="mt-1">
          Runs in your browser. No server, $0. Knows only {data}, and says &ldquo;I don&apos;t know&rdquo; for anything else.
          {mic !== "none" && (
            <>
              <br />
              {MIC_LABEL[mic]}
            </>
          )}
        </p>
      </details>
    </div>
  )
}
