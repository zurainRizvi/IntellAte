import { z } from "zod";
import { editorAction } from "@/editor/actions";
import { draftSummary, llmAnswer, skillsPrompt } from "@/editor/assistant/skills";
import { parseRecipe } from "@/editor/recipe";
import { allow, clientKey } from "@/lib/rate-limit";
import { complete, providers } from "./providers";

/**
 * The editor's LLM assistant. Off (404) until the owner sets a provider in env.
 * Model output is untrusted: it must be JSON, every action is re-validated, and
 * the reply is plain text. Failures return 503 so the editor falls back to its
 * on-device assistant.
 */

const body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(1500) })).min(1).max(30),
  recipe: z.unknown(),
});

export async function GET() {
  const on = providers().length > 0;
  return Response.json({ enabled: on, label: on ? "IntellAte AI" : null });
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {}
    }
  }
  return null;
}

export async function POST(request: Request) {
  if (!providers().length) return Response.json({ error: "Assistant not configured" }, { status: 404 });
  if (!allow(`assist:${clientKey(request.headers)}`, 12, 300)) {
    return Response.json({ error: "Too many messages. The on-device assistant will take over for a bit." }, { status: 429 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  const recipe = parsed.success ? parseRecipe(parsed.data.recipe) : null;
  if (!parsed.success || !recipe) return Response.json({ error: "Bad request" }, { status: 400 });

  const history = parsed.data.messages.slice(-12);
  const out = await complete([
    { role: "system", content: skillsPrompt() },
    { role: "system", content: `Today is ${new Date().toISOString().slice(0, 10)}. The visitor's card right now:\n${JSON.stringify(draftSummary(recipe))}` },
    ...history,
  ]);
  if (!out) return Response.json({ error: "Assistant unavailable" }, { status: 503 });

  const answer = llmAnswer.safeParse(extractJson(out.text));
  if (!answer.success) return Response.json({ error: "Assistant answer was not usable" }, { status: 503 });

  const actions = answer.data.actions.map((a) => editorAction.safeParse(a)).filter((r) => r.success).map((r) => r.data);
  const reply = answer.data.reply.replace(/[<>]/g, "").slice(0, 600);
  return Response.json({ reply, actions, suggestions: answer.data.suggestions.slice(0, 4), source: "llm", provider: out.provider });
}
