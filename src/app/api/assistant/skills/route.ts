import { z } from "zod";
import { editorAction } from "@/editor/actions";
import { SKILLS_VERSION, skillsPrompt } from "@/editor/assistant/skills";

/** IntellAte's skills for any LLM: the system prompt and the action schema, generated from code. */
export const dynamic = "force-static";

export function GET() {
  return Response.json({
    version: SKILLS_VERSION,
    systemPrompt: skillsPrompt(),
    actionSchema: z.toJSONSchema(editorAction, { unrepresentable: "any" }),
  });
}
