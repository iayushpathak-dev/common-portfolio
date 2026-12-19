"use client"

import { ArrowUp, Mic, Square } from "lucide-react"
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

export function Dhvani({ font }: { font: string }) {
  const [status, setStatus] = useState<Status>("intro")
  const [heard, setHeard] = useState("")
  const [said, setSaid] = useState<string[]>([])
  const [progress, setProgress] = useState({ part: 0, done: 0 })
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
    const texts = replyText(r)
    setSaid(texts)
    setProgress({ part: 0, done: 0 })
    setStatus("speaking")
    // Captions move a word at a time: only re-render when the playback moves on a bit.
    let last = { part: 0, done: 0 }
    playVoice(replyAudio(r), texts, {
      onProgress: (part, done) => {
        const step = Math.floor(done * 40) / 40
        if (part === last.part && step === last.done) return
        last = { part, done: step }
        setProgress(last)
      },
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
      setSaid([])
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
      setTyped(finalText || interim) // the words appear in the box as you speak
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
      setTyped("")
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
    setSaid([])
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
    // iPhone: every turn starts with a tap on the mic, the one way Safari listens reliably.
    if (canListen && !iosRef.current) {
      handsFreeRef.current = true
      setHandsFree(true)
    }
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
  // The first tap anywhere on the start screen: Dhvani says hello.
  const send = (q: string) => {
    unlockVoice()
    if (!q.trim()) return
    if (status === "intro") setStatus("idle")
    setTyped("")
    ask(q)
  }
  const talk = () => {
    unlockVoice()
    if (status === "intro") checkMic()
    listen()
  }
  const stop = () => {
    stopVoice()
    setStatus("idle")
  }

  return (
    <main
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-black text-[#EDEDE6] select-none"
      onClick={status === "intro" ? begin : undefined}
    >
      <h1 className="sr-only">Dhvani, Ayush Pathak&apos;s voice AI</h1>
      <header className="flex items-baseline justify-between gap-4 px-5 pt-5 text-[13px] sm:px-12 sm:pt-8">
        <p className="text-white/55">Ayush Pathak&apos;s voice AI</p>
        <Link href="/" className="text-white/55 underline-offset-4 hover:text-white hover:underline" onClick={(e) => e.stopPropagation()}>
          Portfolio
        </Link>
      </header>

      <section className="flex min-h-0 flex-1 flex-col">
        <div className="mt-[4vh] h-40 w-full shrink-0 sm:mt-[6vh] sm:h-60">
          <VoiceLine mode={lineMode} level={level} font={font} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 [scrollbar-width:none] sm:px-12">
          {status === "intro" ? (
            <p className="max-w-[26ch] text-[22px] leading-snug text-white/45 sm:text-[30px]">
              She knows Ayush&apos;s story and tells it in her own voice. Tap anywhere to hear her, or ask below.
            </p>
          ) : (
            <>
              {heard && <p className="mb-3 max-w-[60ch] text-sm text-white/45">You asked: {heard}</p>}
              {said.length > 1 && <PartTrack count={said.length} at={progress.part} />}
              <Caption text={said[progress.part] ?? ""} done={progress.done} />
            </>
          )}
        </div>
      </section>

      <footer className="flex flex-col gap-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:gap-4 sm:pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:px-12">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={status === "thinking" || status === "listening"}
              onClick={() => send(s)}
              className="shrink-0 rounded-full bg-white/[0.07] px-4 py-2 text-[13px] text-white/75 transition-colors hover:bg-white/[0.14] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] disabled:opacity-35"
            >
              {s}
            </button>
          ))}
        </div>

        {/* One box for both: type a question, or tap the mic and say it. */}
        <form
          className="mx-5 flex items-center gap-2 rounded-[28px] bg-white/[0.08] p-2 pl-5 transition-colors focus-within:bg-white/[0.11] sm:mx-12 sm:max-w-2xl"
          onSubmit={(e) => {
            e.preventDefault()
            if (status === "speaking" && !typed.trim()) return stop()
            send(typed)
          }}
        >
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            readOnly={status === "listening"}
            enterKeyHint="send"
            aria-label="Ask Dhvani about Ayush"
            placeholder={status === "listening" ? (inConvo ? "Listening. Ask anything, or say bye" : "Listening\u2026") : waiting ? "Say \u201cHello Dhvani\u201d, or type here" : "Ask about Ayush"}
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-white placeholder:text-white/40 focus:outline-none"
          />
          {canListen && (
            <button
              type="button"
              onClick={talk}
              disabled={status === "thinking"}
              aria-label={status === "listening" ? "Stop listening" : "Ask with your voice"}
              aria-pressed={status === "listening"}
              className={`relative grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] ${
                status === "listening" ? "text-black" : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
              style={status === "listening" ? { backgroundColor: LIME } : undefined}
            >
              {status === "listening" && (
                <span aria-hidden className="absolute inset-0 rounded-full motion-safe:animate-ping" style={{ backgroundColor: LIME, opacity: 0.3 }} />
              )}
              <Mic aria-hidden className="relative size-5" strokeWidth={2.2} />
            </button>
          )}
          {status === "speaking" && !typed.trim() ? (
            <button
              type="submit"
              aria-label="Stop Dhvani"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-[#EDEDE6] text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432]"
            >
              <Square aria-hidden className="size-4" fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!typed.trim() || status === "listening"}
              aria-label="Send"
              className="grid size-11 shrink-0 place-items-center rounded-full text-black transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-25"
              style={{ backgroundColor: LIME }}
            >
              <ArrowUp aria-hidden className="size-5" strokeWidth={2.4} />
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 text-[12px] text-white/40 sm:px-12">
          {canListen && !ios && status !== "intro" && (
            <button
              type="button"
              onClick={toggleHandsFree}
              aria-pressed={handsFree}
              title={handsFree ? "Say \u201cHello Dhvani\u201d once, then just keep talking. Tap to turn off." : "Talk without touching anything"}
              className="flex items-center gap-2 hover:text-white"
            >
              <span className="size-1.5 rounded-full" style={{ backgroundColor: handsFree ? LIME : "rgba(255,255,255,0.3)" }} />
              {handsFree ? "Hands-free on" : "Hands-free off"}
            </button>
          )}
          <HowItWorks mic={canListen ? mic : "none"} />
        </div>
      </footer>
    </main>
  )
}

/** Dhvani's words appear as she says them: spoken words bright, the rest waiting faintly. */
function Caption({ text, done }: { text: string; done: number }) {
  if (!text) return null
  const words = text.split(" ")
  // Where each word ends, as a share of the whole text: longer words take longer to say.
  const ends = words.map((_, i) => words.slice(0, i + 1).join(" ").length / text.length)
  return (
    <p className="max-w-[34ch] text-[22px] leading-[1.3] font-medium tracking-[-0.01em] sm:text-[32px] sm:leading-[1.25]">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => {
          const spoken = ends[i] <= done + 0.04 || done >= 1
          return (
            <span key={i} className="transition-colors duration-200" style={{ color: spoken ? "#EDEDE6" : "rgba(237,237,230,0.16)" }}>
              {w}{" "}
            </span>
          )
        })}
      </span>
    </p>
  )
}

/** Long answers are told in parts: one short bar per part, lit up to the one playing. */
function PartTrack({ count, at }: { count: number; at: number }) {
  return (
    <div className="mb-4 flex max-w-[34ch] gap-1" role="img" aria-label={`Part ${at + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-[3px] flex-1 rounded-full" style={{ backgroundColor: i <= at ? LIME : "rgba(255,255,255,0.12)" }} />
      ))}
    </div>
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
    <div className="max-w-xl text-[12px] leading-relaxed text-white/40">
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
