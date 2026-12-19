"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import { LIME, VoiceLine, type LineMode } from "@/components/dhvani/voice-line"
import { DHVANI_STORY } from "@/content/dhvani-story"
import { buildStoryIndex, reply, replyAudio, replyText, type Reply } from "@/lib/dhvani/story"
import { playVoice, preloadVoice, setAudioSession, stopVoice, unlockVoice } from "@/lib/dhvani/story-voice"
import { findWake, isGoodbye, isQuestion } from "@/lib/dhvani/wake"
import {
  createRecognition,
  isIOS,
  installOnDeviceMic,
  loadVoices,
  micMode as detectMicMode,
  watchMicLevel,
  type MicMode,
  type Recognition,
} from "@/lib/dhvani/voice"

type Status = "intro" | "idle" | "listening" | "thinking" | "speaking"
// Every reply is a part of Ayush's recorded story or one fixed line, in Dhvani's real voice.
const STORY_INDEX = buildStoryIndex()
const line = (name: "hello" | "yes" | "bye"): Reply => ({ kind: "line", line: name })
// What recruiters and visitors ask first.
const SUGGESTIONS = ["Who is Ayush?", "What is he working on?", "Is he open to work?", "Tell me everything"]

export function Dhvani() {
  const [status, setStatus] = useState<Status>("intro")
  const [heard, setHeard] = useState("")
  const [said, setSaid] = useState("")
  const [typed, setTyped] = useState("")
  const [canListen, setCanListen] = useState(true)
  const [mic, setMic] = useState<MicMode>("cloud")
  const stopMicLevel = useRef<(() => void) | null>(null)
  const level = useRef(0)
  const recognition = useRef<Recognition | null>(null)
  // Hands-free: a background listener waits for "Hello Dhvani" whenever Dhvani is idle.
  const [handsFree, setHandsFree] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const handsFreeRef = useRef(false)
  const wakeRef = useRef<Recognition | null>(null)
  // In a conversation: after "Hello Dhvani" once, every answer is followed by listening for the
  // next question, with no wake word, until a silence or "bye".
  const convoRef = useRef(false)
  const [inConvo, setInConvo] = useState(false)
  // iPhone/iPad: Safari asks for the mic again for every new listener and hears nothing while a
  // second mic stream is open. There Dhvani keeps one listener, opens no level meter, and skips
  // the always-on "Hello Dhvani" listener: one tap starts a conversation that keeps going by voice.
  const iosRef = useRef(false)
  const [ios, setIos] = useState(false)
  const silentRef = useRef(0)
  const setConvo = (on: boolean) => {
    if (!on) silentRef.current = 0
    convoRef.current = on
    setInConvo(on)
  }

  useEffect(() => {
    loadVoices() // the browser voice is only a fallback, but have it ready
    preloadVoice(["yes", "dont_know", "bye"].map((l) => `/dhvani/voice/line-${l}.mp3`))
    // ?type shows the text box instead of the mic, for demos in noisy rooms.
    iosRef.current = isIOS()
    const t = setTimeout(() => {
      setIos(iosRef.current)
      setCanListen(createRecognition() !== null && !new URLSearchParams(location.search).has("type"))
    })
    return () => clearTimeout(t)
  }, [])

  const say = useCallback((r: Reply) => {
    setSaid(replyText(r).join(" "))
    setStatus("speaking")
    playVoice(replyAudio(r), replyText(r), {
      onLevel: (v) => {
        level.current = Math.max(level.current, v)
      },
      onEnd: () => setStatus("idle"),
    })
  }, [])

  const ask = useCallback(
    (question: string) => {
      const q = question.trim()
      if (!q) return
      stopVoice()
      setHeard(q)
      setSaid("")
      if (handsFreeRef.current) {
        if (isGoodbye(q)) {
          setConvo(false)
          return say(line("bye"))
        }
        setConvo(true)
      }
      const r = reply(STORY_INDEX, q)
      console.info("[dhvani] reply", { question: q, reply: r.kind === "line" ? r.line : r.ids.join(", ") })
      say(r)
    },
    [say],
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
    unlockVoice()
    stopWake()
    stopVoice()
    if (status === "listening") {
      recognition.current?.stop()
      return
    }
    // First tap with an installable on-device pack: start the download, use the cloud this time.
    if (mic === "downloadable") {
      setMic("downloading")
      installOnDeviceMic().then((ok) => setMic(ok ? "device" : "cloud"))
    }
    // iOS: a listener that already ran once often stays "listening" but never hears again,
    // so each turn gets a fresh one and the old one is shut down first.
    const old = recognition.current
    if (iosRef.current && old) {
      old.onresult = null
      old.onend = null
      old.onerror = null
      old.abort()
    }
    const r = createRecognition(mic === "device")
    if (!r) return setCanListen(false)
    recognition.current = r
    if (iosRef.current && handsFreeRef.current) setConvo(true)
    let finalText = ""
    let interimText = ""
    // iOS can hang in "listening" without ever ending: 8 s with no words counts as a silence,
    // and 1.5 s after the last word counts as the end of the question.
    let ended = false
    let watchdog: ReturnType<typeof setTimeout> | undefined
    const armWatchdog = (ms: number) => {
      if (!iosRef.current) return
      clearTimeout(watchdog)
      watchdog = setTimeout(() => {
        if (ended || recognition.current !== r) return
        r.onend = null
        r.abort()
        finish()
      }, ms)
    }
    r.onresult = (e) => {
      armWatchdog(1500)
      let interim = ""
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText += text
        else interim += text
      }
      interimText = interim
      setHeard(finalText || interim)
      level.current = Math.max(level.current ?? 0, 0.3) // in case the mic level isn't available
    }
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        // iOS refuses a listener that no tap started: stop the conversation, keep the mic button.
        if (iosRef.current) setConvo(false)
        else setCanListen(false)
      }
      // The on-device pack went missing: fall back to the browser's speech service.
      if (e.error === "language-not-supported" && mic === "device") setMic("cloud")
    }
    const finish = () => {
      if (ended) return
      ended = true
      clearTimeout(watchdog)
      stopMicLevel.current?.()
      stopMicLevel.current = null
      // A follow-up may still start with "Hello Dhvani": drop it and keep the question.
      const heardText = finalText || interimText
      const wake = findWake(heardText)
      const question = wake.woke ? wake.rest : heardText.trim()
      if (question) {
        silentRef.current = 0
        return ask(question)
      }
      if (wake.woke) return say(line("yes"))
      // Chrome stops after ~8 s of silence. Give one more round to think, then end the
      // conversation and go back to waiting for the name.
      if (silentRef.current++ >= 1) setConvo(false)
      setStatus((s) => (s === "listening" ? "idle" : s))
    }
    setHeard("")
    setSaid("")
    setStatus("listening")
    r.onend = finish
    if (iosRef.current) setAudioSession("play-and-record")
    try {
      r.start()
      armWatchdog(8000)
    } catch {
      setStatus("idle")
      return setConvo(false)
    }
    if (iosRef.current) return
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
    unlockVoice()
    checkMic()
    if (canListen) {
      handsFreeRef.current = true
      setHandsFree(true)
    }
    // iOS: no wake word there, so after hello Dhvani listens for the first question straight away.
    if (iosRef.current && canListen) setConvo(true)
    say(line("hello"))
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
    if (!handsFreeRef.current || wakeRef.current || iosRef.current) return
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
      sayRef.current(line("yes"))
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
    }, iosRef.current ? 700 : 250)
    return () => clearTimeout(t)
  }, [handsFree, startWake, status])

  // Never listen for the name while Dhvani is talking: it would hear itself.
  useEffect(() => {
    if (status === "speaking" || status === "thinking" || status === "listening") stopWake()
  }, [status])

  // Mic already allowed on an earlier visit: skip the tap and wait for "Hello Dhvani" right away.
  useEffect(() => {
    if (!canListen || iosRef.current) return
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

  // Tab hidden or closed: let go of the mic. On iPhone a tab still holding the mic keeps the
  // phone in call mode, and sound in other tabs goes quiet or silent.
  useEffect(() => {
    const release = () => {
      if (document.visibilityState === "visible") return
      const r = recognition.current
      if (r) {
        r.onresult = null
        r.onend = null
        r.onerror = null
        r.abort()
        recognition.current = null
      }
      stopWake()
      stopVoice()
      setConvo(false)
      setStatus((s) => (s === "intro" ? s : "idle"))
    }
    document.addEventListener("visibilitychange", release)
    window.addEventListener("pagehide", release)
    return () => {
      document.removeEventListener("visibilitychange", release)
      window.removeEventListener("pagehide", release)
    }
  }, [])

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
                onClick={() => {
                  unlockVoice()
                  ask(s)
                }}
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

          {canListen && !ios && (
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

          <HowItWorks mic={canListen ? mic : "none"} />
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

function HowItWorks({ mic }: { mic: MicMode }) {
  return (
    <div className="max-w-xl text-center font-mono text-[10px] leading-relaxed text-white/40">
      {/* The technical details stay one tap away, so the screen reads simple for visitors. */}
      <details className="[&_summary::-webkit-details-marker]:hidden">
        <summary className="cursor-pointer list-none underline-offset-4 hover:text-white hover:underline">How Dhvani works</summary>
        <p className="mt-1">
          Dhvani knows Ayush&apos;s story in {DHVANI_STORY.length} parts, recorded once in her own voice. She plays the part
          that answers your question, right in your browser. No server, $0, and &ldquo;I don&apos;t know&rdquo; for anything
          else.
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
