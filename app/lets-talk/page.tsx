import { Noto_Sans_Devanagari } from "next/font/google"

import { Dhvani } from "@/components/dhvani/dhvani"
import { pageMetadata } from "@/lib/seo"

// ध्वनि is drawn in this face, and its top bar becomes Dhvani's voice line.
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["700"], display: "swap" })

export const metadata = pageMetadata({
  title: "Talk to Dhvani, Ayush Pathak's voice AI",
  description:
    "Dhvani is a voice-only AI that tells Ayush Pathak's story in her own voice. Ask her about his work, projects and experience. It runs in your browser, $0.",
  path: "/lets-talk",
})

export default function LetsTalkPage() {
  return <Dhvani font={devanagari.style.fontFamily} />
}
