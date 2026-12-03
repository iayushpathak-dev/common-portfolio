import type { Project } from "@/content/types"

export const livenessVerification: Project = {
  id: "project-liveness-verification",
  slug: "liveness-verification",
  contentType: "project",
  title: "Liveness Verification and QR Attendance",
  summary:
    "Face-based check-in for gym workouts inside partner apps: an in-browser face check (TensorFlow Face Landmarks + MediaPipe) that grades camera frames for alignment, eyes, light and blur, captures the sharpest frame, then gets the final liveness verdict from a third-party anti-spoofing API. QR check-in and bookings use it whenever a face check is needed.",
  publicationStatus: "published",
  evidence: "Professional Experience",
  organization: "FITPASS",
  period: "Nov 2022 to Present",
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
  updatedAt: "2026-11-24",
  sections: {
    problem:
      "Corporate members check in at gyms by scanning a QR code with their phone. To stop one membership being shared, the backend can ask for a face check before a check-in or a booking, and members also add a verified profile photo. All of it has to run inside partner apps' WebViews on whatever phone the member has.",
    challenge: `- Phones range from flagships to low-end Androids, with different cameras, GPUs and lighting. Some GPUs break the GPU face model completely.
- The final liveness check is paid per call, so blurry, dark or empty photos must never reach it.
- The face check sits in the middle of other flows (check-in, booking, profile photo, onboarding, device replacement). When it passes, the user has to land back in the right flow with their original action completed.`,
    contribution: `I built the whole flow, from the camera to the check-in.

**Live face check in the browser**

- Face detection: TensorFlow Face Landmarks Detection on the MediaPipe runtime, warmed up before the camera opens.
- GPU fallback: on GPUs known to fail with the GPU model, the app switches to MediaPipe Tasks on the CPU, so those phones still work without slowing down everyone else.
- Frame grading against a set of rules: face inside the oval, the right distance from the camera, looking straight, eyes open, good lighting and a sharp image. Sharpness is measured as the **variance of the Laplacian** on a fixed-size grayscale crop, so the score doesn't change with camera resolution.
- Multiple-face guard: a second detector checks for another face near the user, tuned so detector jitter doesn't block real users.
- Live guidance: each failed rule shows its own message ("Move a little closer", "Too dark", "Hold your phone steady") without flickering.
- Strict, then relaxed: rules start strict and relax over time, so users in poor conditions can still finish.
- Auto-capture: once several frames in a row pass every rule, the **sharpest** of them is captured, with no countdown.
- Camera tuning: front camera with continuous autofocus, exposure and white balance where the device supports it.
- Self-scheduling loop: the detection loop schedules its next run only after the current one finishes, so slow runs on low-end phones never overlap.

**Capture and liveness**

- The frame is cropped and compressed step by step until it fits the upload limit, so the face stays sharp.
- Local gate before the paid call: the photo must contain exactly one sharp face before it is sent on.
- Final verdict from a liveness API: a dedicated anti-spoofing service decides whether the photo is a real, live person or a spoof (a printed photo, a screen, a mask). The browser checks only make sure a good photo reaches it. Its answer is turned into a clear pass or fail with friendly retry messages.
- Each backend outcome after upload has its own clear screen.

**QR check-in, pass and flows**

- QR scan with \`html5-qrcode\`, with the scanner stopped cleanly after each scan. When a face check is needed, the user goes straight to it.
- Show your pass: a time-stamped QR pass for the member.
- Resume after the check: before the face check, the flow saves where the user came from and what they were doing. After a pass, that action is **completed automatically** and the user lands on the right success screen. The same component serves 5 flows: booking, QR check-in, profile photo, onboarding photo and device replacement.
- One-device rule: a reusable device check registers the user's device and sends new devices to device-replacement screens (which also use the face check).
- Debugging and analytics: a developer view of the detector numbers helped debug Android devices without remote devtools, and every step is tracked in analytics.`,
    architecture: `\`\`\`text
Check-in / booking ──► face check needed
        │  save where the user was
        ▼
Camera (getUserMedia, continuous focus/exposure)
        │ self-scheduled loop
        ▼
Face Landmarks (TF.js + MediaPipe)  ── or ──  MediaPipe Tasks on CPU
        + second-face guard
        ▼
Rules: oval · distance · angle · eyes · light · blur (Laplacian)
        │ strict → relaxed · guidance messages
        ▼
clear frames ──► capture sharpest ──► crop + compress
        ▼
Local gate (1 sharp face) ──► liveness API (final verdict)
        ▼
Upload ──► pass: finish the saved action ──► success
        └─► other outcomes: clear screens and retry
\`\`\``,
    decisions: `- **Check quality locally, verify liveness with a dedicated service.** The browser rejects bad frames for free. The paid anti-spoofing API only sees photos likely to pass and gives the final yes or no.
- Pick the device's detector at runtime. Falling back to the CPU fixed devices where the GPU model returned nothing, without slowing down everyone else.
- Capture the best frame, not the first. Waiting for several clear frames and sending the sharpest one avoids uploading a frame caught mid-movement.
- Strict first, relaxed later. Good photos by default, but nobody is stuck forever in bad light.
- The backend decides when a face check is needed, so the rule can change without an app release.
- Resume instead of restart. A member who passes the face check doesn't have to scan or book again.`,
    tradeoffs: `- **In-browser vs server-side face detection:** in-browser keeps video on the device and gives instant feedback, but depends on the phone's hardware and the model download.
- Landmark checks vs dedicated liveness services: landmark rules are cheap and private but can be fooled by a photo or video, so the final decision goes to a dedicated anti-spoofing API that costs money per call.
- Relaxed thresholds: let more real users through in poor conditions, at the cost of slightly lower photo quality.`,
    limitations: null,
    impact: null,
    lessons: null,
  },
  relatedArticles: [],
  todos: [],
}
