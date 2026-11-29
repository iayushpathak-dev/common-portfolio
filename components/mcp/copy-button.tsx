"use client"

import { Check, Copy } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { trackEvent } from "@/lib/analytics"

export function CopyButton({ text, label = "Copy", eventName = "mcp_copy" }: { text: string; label?: string; eventName?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          trackEvent(eventName, { copied: label })
          setTimeout(() => setCopied(false), 1500)
        } catch {}
      }}
      aria-label={copied ? "Copied" : `${label}: ${text}`}
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {copied ? "Copied" : label}
    </Button>
  )
}
