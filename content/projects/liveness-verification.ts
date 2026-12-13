import type { Project } from "@/content/types"

export const livenessVerification: Project = {
  id: "project-liveness-verification",
  slug: "liveness-verification",
  contentType: "project",
  title: "Liveness Verification and QR Attendance",
  summary:
    "Face check for gym check-ins and bookings inside partner apps. The browser guides the member to a clear photo, and a third-party liveness service decides whether it is a real, live person. QR check-in and bookings use it whenever a face check is needed.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
  categories: ["AI", "Web App"],
  tags: ["Computer Vision", "Face detection", "Liveness", "QR Scanning", "WebView", "React.js"],
  stack: ["React.js", "TensorFlow.js and MediaPipe", "Third-party liveness API", "Camera and Canvas APIs"],
  visual: { kind: "icon", icon: "scan-face" },
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "Corporate members check in at gyms by scanning a QR code with their phone. To stop one membership being shared, the backend can ask for a face check before a check-in or a booking, and members also add a verified profile photo. All of it has to run inside partner apps' WebViews on whatever phone the member has.",
    challenge: `- Phones range from flagships to low-end Androids, with very different cameras and lighting.
- The liveness check is paid per call, so bad photos should never reach it.
- The face check sits inside other flows (check-in, booking, profile photo), and the member has to land back where they were once it passes.`,
    contribution: `I built the whole flow, from the camera screen to the check-in.

- Guided capture: the camera screen finds the face and tells the member what to fix (move closer, more light, hold still) until the photo is good enough.
- Works on most phones: the app picks a detection setup that suits the device, so low-end phones work too.
- The best photo, not the first: the app waits for a few clear frames and keeps the sharpest one.
- Liveness from a dedicated service: a third-party anti-spoofing service gives the final answer on whether the photo shows a real person. The browser only makes sure it gets a good photo.
- Back to where you were: after a pass, the member's original action (check-in, booking, photo update) finishes on its own, so they don't start again.
- QR check-in and a member pass: scanning the gym's QR code starts the check-in, and members can show a QR pass at the front desk.`,
    architecture: `\`\`\`text
Check-in / booking ──► face check needed?
        ▼
Camera screen ──► face detection in the browser ──► live guidance
        ▼
Sharpest clear frame captured
        ▼
Liveness service (final verdict)
        ▼
Pass ──► original action completes ──► success
Fail ──► clear message and retry
\`\`\``,
    decisions: `- **Photo quality in the browser, liveness on a dedicated service.** Bad photos are rejected for free, and only good ones go to the paid check.
- The backend decides when a face check is needed, so the rule can change without an app release.
- Resume instead of restart. A member who passes doesn't have to scan or book again.`,
    tradeoffs: `- **In-browser vs server-side detection:** in the browser the video stays on the phone and feedback is instant, but it depends on the phone's hardware.
- **Strict vs forgiving checks:** strict checks give better photos, but people in poor light can get stuck, so the checks ease off a little over time.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
