import { ImageResponse } from "next/og"

import { PORTFOLIO } from "@/lib/portfolio"

// Link preview image for LinkedIn, WhatsApp, X and Slack. Applies to every page that doesn't
// define its own. Kept text-only (no photo) so it renders the same everywhere.

export const alt = `${PORTFOLIO.profile.name}, ${PORTFOLIO.profile.role}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  const { name, role, initials, totalExperience } = PORTFOLIO.profile
  const tags = ["React.js", "Next.js", "TypeScript", "Performance", "AI assistant"]
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #141627 0%, #1e1b4b 55%, #312e81 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            {initials}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>{name}</div>
            <div style={{ display: "flex", fontSize: 34, color: "#c7d2fe" }}>{`${role} · ${totalExperience}`}</div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 40, lineHeight: 1.25, maxWidth: 1000 }}>
            I build fast React and Next.js apps. Ask my AI assistant about my work.
          </div>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            {tags.map((t) => (
              <div
                key={t}
                style={{
                  display: "flex",
                  fontSize: 26,
                  padding: "8px 20px",
                  borderRadius: 999,
                  border: "2px solid rgba(199,210,254,0.45)",
                  color: "#e0e7ff",
                }}
              >
                {t}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#a5b4fc" }}>
          <div style={{ display: "flex" }}>ayushpathak.co.in</div>
          <div style={{ display: "flex" }}>Open to full-time roles</div>
        </div>
      </div>
    ),
    size,
  )
}
