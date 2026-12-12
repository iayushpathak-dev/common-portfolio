import type { Project } from "@/content/types"

export const livenessVerification: Project = {
  id: "project-liveness-verification",
  slug: "liveness-verification",
  contentType: "project",
  title: "Liveness Verification and QR Attendance",
  summary:
    "Face-based check-in that runs in the browser using TensorFlow.js and MediaPipe. It checks photo quality on the device, then sends the best frame to a liveness service for the final decision.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "Professional work",
  categories: ["AI", "Web App"],
  tags: ["TensorFlow.js", "MediaPipe", "Face Landmarks", "Liveness", "QR Scanning", "Computer Vision"],
  stack: [
    "TensorFlow.js Face Landmarks Detection (MediaPipe runtime)",
    "MediaPipe Tasks Vision (FaceLandmarker, BlazeFace)",
    "Third-party liveness API",
    "html5-qrcode",
    "React.js",
    "getUserMedia / Canvas",
  ],
  visual: { kind: "icon", icon: "scan-face" },
  updatedAt: "2026-12-12",
  sections: {
    problem: `To stop memberships from being shared, users sometimes need to verify their face before checking in at a gym. This had to work inside WebViews on all kinds of phones.`,
    challenge: `Phones vary a lot in camera quality and power, and the final liveness check costs money per call. Bad photos had to be filtered out before reaching it.`,
    contribution: `I built the full flow, from the camera to check-in.

- Ran face detection in the browser with TensorFlow.js and MediaPipe, with a CPU fallback for phones where the GPU model fails.
- Checked each camera frame for alignment, lighting, open eyes and sharpness, with live tips for the user.
- Captured the sharpest good frame automatically and sent only that to the liveness service.
- Brought the user back to what they were doing (check-in or booking) after a successful check.`,
    architecture: null,
    decisions: `- **Check quality on the device, verify liveness on a dedicated service.** This keeps costs down.
- **Pick the best frame, not the first one.**
- **Strict rules first, relaxed later,** so nobody gets stuck in bad lighting.`,
    tradeoffs: `- In-browser detection gives instant feedback and keeps video on the device, but depends on the phone's hardware.
- Relaxing the rules helps more real users pass, at the cost of slightly lower photo quality.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
