import { isJobSession } from "@/lib/jobs/auth"
import { actOps } from "@/lib/ops/handlers"

export const POST = (req: Request) => actOps(req, "jobs", isJobSession)
