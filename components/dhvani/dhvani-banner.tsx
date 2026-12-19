"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"

import { LIME, VoiceLine } from "@/components/dhvani/voice-line"

// Home page entry to /lets-talk: the same black screen and lime line as Dhvani itself,
// so the visitor sees the voice before they hear it.
export function DhvaniBanner() {
  const level = useRef(0)

  // A few soft "words" every couple of seconds, so the line looks like it is about to speak.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let i = 0
    const id = setInterval(() => {
      i++
      if (i % 8 < 4) level.current = 0.25 + Math.random() * 0.35
    }, 260)
    return () => clearInterval(id)
  }, [])

  return (
    <section
      aria-labelledby="dhvani-banner-title"
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-black text-white"
    >
      {/* The line sits on top and the words hang from it, like Hindi letters from the shirorekha. */}
      <div className="pointer-events-none h-16 sm:h-20">
        <VoiceLine mode="idle" level={level} />
      </div>
      <div className="relative flex flex-col gap-5 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
        <div className="max-w-xl">
          <p className="text-sm font-semibold" lang="hi">
            ध्वनि <span className="ml-1 font-mono text-[10px] font-normal tracking-[0.2em] text-white/50 uppercase">voice AI</span>
          </p>
          <h2 id="dhvani-banner-title" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            Don&apos;t read my resume. Ask it.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/70 sm:text-base">
            Dhvani is my voice AI. It answers only from this portfolio, runs in your browser and costs $0. Say
            &ldquo;Hello Dhvani&rdquo;.
          </p>
        </div>
        <Link
          href="/lets-talk"
          className="inline-flex shrink-0 items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-black transition hover:brightness-110"
          style={{ backgroundColor: LIME }}
        >
          Talk to Dhvani
        </Link>
      </div>
    </section>
  )
}
