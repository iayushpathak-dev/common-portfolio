import { isOpsSession } from "@/lib/ops/auth"
import { readOps } from "@/lib/ops/handlers"

export const GET = (req: Request) => readOps(req, "growth", isOpsSession)
