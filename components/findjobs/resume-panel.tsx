"use client"

import { useCallback, useEffect, useState } from "react"

import { field } from "@/components/findjobs/shared"
import type { Call } from "@/components/findjobs/use-admin-api"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { SavedResume } from "@/lib/jobs/resume"
import type { Application } from "@/lib/jobs/schema"
import { PORTFOLIO } from "@/lib/portfolio"
import { SITE_URL as PORTFOLIO_URL } from "@/lib/site"

type Draft = { company: string; role: string; jobDescription: string; notes: string; applicationId: string }
const empty: Draft = { company: "", role: "", jobDescription: "", notes: "", applicationId: "" }

export function ResumePanel({ call, applications }: { call: Call; applications: Application[] }) {
  const [resumes, setResumes] = useState<SavedResume[]>([])
  const [open, setOpen] = useState<SavedResume | null>(null)
  const [draft, setDraft] = useState<Draft>(empty)
  const [working, setWorking] = useState(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await call<{ resumes: SavedResume[] }>("/api/findjobs/resume")
      setResumes(data.resumes)
    } catch (error) {
      setMessage({ text: (error as Error).message, error: true })
    }
  }, [call])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load saved resumes once when the tab opens
    void load()
  }, [load])

  function pickApplication(id: string) {
    const app = applications.find((a) => a.id === id)
    setDraft((d) => ({ ...d, applicationId: id, company: app?.company ?? d.company, role: app?.role ?? d.role }))
  }

  async function generate() {
    setWorking(true)
    setMessage({ text: "Writing your resume and prep plan. This takes about 20 to 40 seconds." })
    try {
      const body = { action: "generate", ...draft, applicationId: draft.applicationId || undefined }
      const data = await call<{ resume: SavedResume }>("/api/findjobs/resume", { method: "POST", body })
      setOpen(data.resume)
      setResumes((r) => [data.resume, ...r])
      setMessage({ text: `Done. Resume for ${data.resume.role} at ${data.resume.company} is saved.` })
    } catch (error) {
      setMessage({ text: (error as Error).message, error: true })
    } finally {
      setWorking(false)
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this resume?")) return
    try {
      await call("/api/findjobs/resume", { method: "POST", body: { action: "delete", id } })
      setResumes((r) => r.filter((x) => x.id !== id))
      if (open?.id === id) setOpen(null)
    } catch (error) {
      setMessage({ text: (error as Error).message, error: true })
    }
  }

  if (open) return <ResumeView resume={open} onBack={() => setOpen(null)} onDelete={() => remove(open.id)} />

  const ready = draft.company.trim() && draft.role.trim() && draft.jobDescription.trim().length >= 80

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-lg border p-4">
        <div>
          <h2 className="font-semibold">Make a resume for one job</h2>
          <p className="text-sm text-muted-foreground">
            Paste the job post. You get a resume built only from your real experience, in plain words, plus what to study and how to prepare.
          </p>
        </div>
        {applications.length > 0 && (
          <label className="flex flex-col gap-1 text-sm">
            From an application (optional)
            <select value={draft.applicationId} onChange={(e) => pickApplication(e.target.value)} className={field}>
              <option value="">None</option>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.company}, {a.role}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Company
            <input value={draft.company} onChange={(e) => setDraft({ ...draft, company: e.target.value })} className={field} maxLength={120} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Job title
            <input value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} className={field} maxLength={120} />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Job description
          <Textarea
            value={draft.jobDescription}
            onChange={(e) => setDraft({ ...draft, jobDescription: e.target.value })}
            rows={9}
            maxLength={12000}
            placeholder="Paste the full job post here"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Anything to stress (optional)
          <input
            value={draft.notes}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
            className={field}
            maxLength={1000}
            placeholder="For example: highlight performance work, keep it to one page"
          />
        </label>
        <div className="flex items-center gap-3">
          <Button onClick={generate} disabled={!ready || working}>
            {working ? "Writing..." : "Make my resume"}
          </Button>
          {!ready && <span className="text-xs text-muted-foreground">Fill company, job title and paste the job description.</span>}
        </div>
        {message && (
          <p role="status" className={`text-sm ${message.error ? "text-destructive" : "text-muted-foreground"}`}>
            {message.text}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Saved resumes ({resumes.length})</h2>
        {resumes.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
        <ul className="flex flex-col divide-y rounded-lg border">
          {resumes.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <button type="button" className="text-left" onClick={() => setOpen(r)}>
                <span className="font-medium">{r.company}</span>, {r.role}
                <span className="block text-xs text-muted-foreground">
                  Match {r.match.score}% · {new Date(r.createdAt).toLocaleDateString()}
                </span>
              </button>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setOpen(r)}>
                  Open
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(r.id)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ResumeView({ resume: r, onBack, onDelete }: { resume: SavedResume; onBack: () => void; onDelete: () => void }) {
  const p = PORTFOLIO.profile
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(r.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {}
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button size="sm" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button size="sm" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
        <Button size="sm" variant="outline" onClick={copy}>
          {copied ? "Copied" : "Copy as text"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDelete}>
          Delete
        </Button>
      </div>

      <section className="grid gap-3 rounded-lg border p-4 sm:grid-cols-3 print:hidden">
        <div>
          <p className="text-xs text-muted-foreground">Match for {r.role}</p>
          <p className="text-3xl font-semibold">{r.match.score}%</p>
          {r.cleaned.length > 0 && <p className="mt-1 text-xs text-muted-foreground">Replaced AI-sounding words: {r.cleaned.join(", ")}</p>}
        </div>
        <List title="Where you fit" items={r.match.strongMatches} />
        <List title="Gaps (not on the resume)" items={r.match.gaps} />
      </section>

      {/* The printable resume, laid out like public/resume.pdf. Everything else is hidden when printing. */}
      <article
        id="tailored-resume"
        className="resume-print mx-auto w-full max-w-[816px] rounded-lg border bg-white px-12 py-10 text-[13px] leading-[1.35] text-black"
        style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
      >
        <header className="mb-3 border-b border-neutral-400 pb-3">
          <h1 className="text-[28px] leading-tight font-bold">{p.name.toUpperCase()}</h1>
          <p className="text-[14px] font-bold">{r.headline}</p>
          <p className="text-[12.5px]">
            {p.contact.phone} • {p.contact.email} • {plainUrl(p.contact.linkedin)} • {plainUrl(PORTFOLIO_URL)}
          </p>
        </header>
        <Section title="Professional Summary">
          <p>
            <Bold text={r.summary} />
          </p>
        </Section>
        <Section title="Skills">
          {r.skills.map((s) => (
            <p key={s.group}>
              <span className="font-bold">{s.group}:</span> {s.items.join(", ")}
            </p>
          ))}
        </Section>
        <Section title="Work Experience">
          {r.experience.map((e) => (
            <div key={`${e.company}-${e.role}`} className="mb-1.5">
              <p className="flex justify-between gap-2 text-[13.5px] font-bold">
                <span>
                  {e.role} | {e.company}
                </span>
                <span className="shrink-0 font-normal">{e.period}</span>
              </p>
              {e.tech && <p>{e.tech.replace(/^Tech:\s*/i, "")}</p>}
              <ul className="ml-5 list-disc">
                {e.bullets.map((b) => (
                  <li key={b}>
                    <Bold text={b} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>
        {r.projects.length > 0 && (
          <Section title="Projects">
            {r.projects.map((pr) => (
              <div key={pr.name} className="mb-1">
                <p className="font-bold">{pr.name}</p>
                <ul className="ml-5 list-disc">
                  {pr.bullets.map((b) => (
                    <li key={b}>
                      <Bold text={b} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Section>
        )}
        <Section title="Education">
          {r.education.map((e) => {
            const [degree, ...rest] = e.split(", ")
            return (
              <p key={e}>
                <span className="font-bold">{degree}</span>
                {rest.length > 0 && `, ${rest.join(", ")}`}
              </p>
            )
          })}
        </Section>
      </article>

      <section className="flex flex-col gap-4 rounded-lg border p-4 print:hidden">
        <h2 className="text-lg font-semibold">How to prepare for {r.company}</h2>
        {r.prep.studyFirst.length > 0 && (
          <div>
            <h3 className="mb-1 font-medium">Study these first</h3>
            <ol className="ml-5 list-decimal space-y-1 text-sm">
              {r.prep.studyFirst.map((s) => (
                <li key={s.topic}>
                  <span className="font-medium">{s.topic}.</span> {s.why} <span className="text-muted-foreground">How: {s.how}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <List title="Questions they will likely ask" items={r.prep.likelyQuestions} />
        <List title="Stories from your work to tell" items={r.prep.storiesToTell} />
        <List title="Good questions to ask them" items={r.prep.questionsToAsk} />
        {r.prep.plan.length > 0 && (
          <div>
            <h3 className="mb-1 font-medium">Plan</h3>
            <ul className="space-y-1 text-sm">
              {r.prep.plan.map((d) => (
                <li key={d.day}>
                  <span className="font-medium">{d.day}:</span> {d.focus}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          Written by {r.model} from your portfolio facts only. Read it once before you send it.
        </p>
      </section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-2.5">
      <h2 className="mb-1 text-[14px] font-bold uppercase">{title}</h2>
      {children}
    </section>
  )
}

/** Renders **bold** parts (key numbers) the way the PDF resume does. */
function Bold({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*.+?\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
      )}
    </>
  )
}

const plainUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "")

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="mb-1 text-sm font-medium">{title}</h3>
      <ul className="ml-5 list-disc space-y-0.5 text-sm">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  )
}
