import { Dhvani } from "@/components/dhvani/dhvani"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({
  title: "Talk to Dhvani, Ayush Pathak's voice AI",
  description:
    "Dhvani is a voice-only AI that answers from Ayush Pathak's portfolio. It runs in your browser with an open model, no server and $0. Ask it anything about his work.",
  path: "/lets-talk",
})

export default function LetsTalkPage() {
  return <Dhvani />
}
