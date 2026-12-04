import { OpsPage } from "@/components/ops/ops-page"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({
  title: "Skill growth (private)",
  description: "Private portfolio, skills and freelancing dashboard.",
  path: "/skill-growth",
  noIndex: true,
})

export default function SkillGrowthPage() {
  return <OpsPage workspace="skill" />
}
