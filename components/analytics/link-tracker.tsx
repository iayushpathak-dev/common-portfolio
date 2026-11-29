"use client"

import { useEffect } from "react"

import { trackEvent } from "@/lib/analytics"

/** Maps a clicked link to an analytics event, or null when the link isn't one we track. */
export function linkEvent(href: string): { name: string; params: Record<string, string> } | null {
  if (href.startsWith("mailto:")) return { name: "contact_click", params: { method: "email" } }
  if (href.startsWith("tel:")) return { name: "contact_click", params: { method: "phone" } }
  let url: URL
  try {
    url = new URL(href, "https://local.invalid")
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, "")
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return { name: "contact_click", params: { method: "whatsapp" } }
  if (host.endsWith("linkedin.com")) return { name: "contact_click", params: { method: "linkedin" } }
  if (host === "github.com") return { name: "contact_click", params: { method: "github" } }
  if (host === "x.com" || host === "twitter.com") return { name: "contact_click", params: { method: "x" } }
  if (url.pathname.toLowerCase().endsWith(".pdf")) {
    return { name: "file_download", params: { file_name: url.pathname.split("/").pop() ?? "", file_extension: "pdf" } }
  }
  return null
}

/** One listener for the whole site: reports contact link clicks and resume downloads. */
export function LinkTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]")
      if (!link) return
      const href = link.getAttribute("href") ?? ""
      const event = linkEvent(href)
      if (!event) return
      // Never send an email address or phone number to analytics.
      const safeUrl = /^(mailto|tel):/i.test(href) ? undefined : href
      trackEvent(event.name, { ...event.params, link_url: safeUrl })
    }
    document.addEventListener("click", onClick, { capture: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [])
  return null
}
