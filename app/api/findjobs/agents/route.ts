import { isJobSession } from "@/lib/jobs/auth"
import { readOps } from "@/lib/ops/handlers"

// The job agents' pipeline, shown in the /findjobs "Agents" tab. Uses the /findjobs login.
export const GET = (req: Request) => readOps(req, "jobs", isJobSession)
