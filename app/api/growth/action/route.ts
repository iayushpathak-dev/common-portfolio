import { isOpsSession } from "@/lib/ops/auth"
import { actOps } from "@/lib/ops/handlers"

export const POST = (req: Request) => actOps(req, "growth", isOpsSession)
