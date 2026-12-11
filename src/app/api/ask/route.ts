import { fallbackAnswer, supportReply } from "@/lib/ask/fallback";
import { languageOf, systemPrompt, wantsCall, wantsReport, wantsSupport, type Hint } from "@/lib/ask/knowledge";
import { streamAnswer, type ChatMessage } from "@/lib/ask/models";
import { allow, clientKey } from "@/lib/rate-limit";

/**
 * The site assistant. Takes the conversation so far, answers as plain text
 * (with [[card:slug]] markers the chat turns into cards), streamed as it's
 * written. Nothing is stored: the conversation lives in the visitor's browser.
 */

const MAX_TURNS = 12;
const MAX_CHARS = 1200;

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

export async function POST(request: Request) {
  if (!allow(`ask:${clientKey(request.headers)}`, 15, 200)) {
    return text("You're asking faster than I can keep up 😅 Give me a minute and ask again.", 429);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return text("Sorry, I didn't catch that.", 400);
  }
  const raw = (body as { messages?: unknown; page?: unknown })?.messages;
  const page = (body as { page?: unknown })?.page;
  if (!Array.isArray(raw) || raw.length === 0) return text("Sorry, I didn't catch that.", 400);

  const history: ChatMessage[] = raw
    .slice(-MAX_TURNS)
    .filter((m): m is { role: "user" | "assistant"; content: string } =>
      Boolean(m) && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim().length > 0,
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  const last = history.at(-1);
  if (!last || last.role !== "user") return text("Sorry, I didn't catch that.", 400);

  const where = typeof page === "string" && /^\/[\w\-/?=&#.]{0,120}$/.test(page) ? page : null;
  // A nudge for the model when the visitor clearly needs a support card it hasn't already been shown.
  const offered = (w: string) => history.some((m) => m.role === "assistant" && m.content.includes(`[[${w}`));
  const hint: Hint =
    wantsReport(last.content) || (offered("report") && /\bstill\b.*\b(not|doesn'?t|isn'?t|won'?t|broken|same)\b|\b(ab|abhi) bhi\b/i.test(last.content))
      ? // Reported already and still stuck: a person should help, so offer a call.
        offered("report") ? (offered("callback") ? null : "callback") : "report"
      : wantsCall(last.content) && !offered("callback")
        ? "callback"
        : wantsSupport(last.content)
          ? "support"
          : null;
  // Problems and help requests get their card straight away. So do call requests in Urdu, where the
  // free models too often answer in English; in English the model adds a line that fits the conversation.
  if (hint === "report" || hint === "support" || (hint === "callback" && languageOf(last.content) !== "English")) {
    return new Response(supportReply(hint, last.content), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-ask": "card" } });
  }
  const stream = await streamAnswer([{ role: "system", content: systemPrompt(where, languageOf(last.content), hint) }, ...history], request.signal);
  if (stream) return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-ask": "model" } });
  return new Response(fallbackAnswer(last.content), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-ask": "fallback" },
  });
}
