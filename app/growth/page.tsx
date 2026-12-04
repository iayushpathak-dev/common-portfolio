import { GrowthDashboard } from "@/components/growth/growth-dashboard"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({
  title: "Growth (private)",
  description: "Private channel growth dashboard.",
  path: "/growth",
  noIndex: true,
})

export default function GrowthPage() {
  return <GrowthDashboard />
}
