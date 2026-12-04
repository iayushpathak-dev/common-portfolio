import { readStatus } from "@/lib/ops/handlers"

export const GET = (req: Request) => readStatus(req)
