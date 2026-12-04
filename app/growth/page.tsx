import { OpsPage } from "@/components/ops/ops-page"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({
  title: "YouTube growth (private)",
  description: "Private channel growth dashboard.",
  path: "/growth",
  noIndex: true,
})

export default function GrowthPage() {
  return <OpsPage workspace="growth" />
}
