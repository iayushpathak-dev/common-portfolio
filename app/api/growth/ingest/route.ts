import { ingestOps } from "@/lib/ops/handlers"

export const POST = (req: Request) => ingestOps(req, "growth")
