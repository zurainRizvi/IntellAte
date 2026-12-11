import { cardWidgets } from "@/lib/ask/knowledge";

/** The cards the assistant can show, built once at deploy time. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(cardWidgets());
}
