/**
 * Free models only. Each Groq model has its own free daily allowance, so when
 * one is busy or used up the next one answers. Cloudflare Workers AI joins the
 * chain only if the owner adds its two variables in Vercel. Nothing here can
 * be billed: there is no paid plan behind either key.
 */

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

type Provider = { name: string; url: string; key: string; model: string; extra: Record<string, unknown> };

function providers(): Provider[] {
  const list: Provider[] = [];
  const groq = process.env.GROQ_API_KEY;
  if (groq) {
    const url = "https://api.groq.com/openai/v1/chat/completions";
    list.push(
      { name: "groq", url, key: groq, model: "openai/gpt-oss-120b", extra: { reasoning_effort: "low", include_reasoning: false } },
      { name: "groq", url, key: groq, model: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
      { name: "groq", url, key: groq, model: "openai/gpt-oss-20b", extra: { reasoning_effort: "low", include_reasoning: false } },
    );
  }
  const cfAccount = process.env.CLOUDFLARE_ACCOUNT_ID;
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  if (cfAccount && cfToken) {
    list.push({
      name: "cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${cfAccount}/ai/v1/chat/completions`,
      key: cfToken,
      model: "@cf/openai/gpt-oss-120b",
      extra: { reasoning_effort: "low" },
    });
  }
  return list;
}

/** Models that refused recently (rate limit), skipped until the time stored here. */
const restingUntil = new Map<string, number>();

/**
 * Streams the answer's text. Resolves to null when no model could start
 * answering, so the caller can fall back to the built-in answers.
 */
export async function streamAnswer(messages: ChatMessage[], signal: AbortSignal): Promise<ReadableStream<Uint8Array> | null> {
  for (const p of providers()) {
    const id = `${p.name}:${p.model}`;
    if ((restingUntil.get(id) ?? 0) > Date.now()) continue;
    let res: Response;
    try {
      res = await fetch(p.url, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${p.key}` },
        body: JSON.stringify({ model: p.model, messages, stream: true, temperature: 0.4, max_completion_tokens: 900, ...p.extra }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
        cache: "no-store",
      });
    } catch (err) {
      if (signal.aborted) return null;
      console.error(`[ask] ${id} unreachable: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    if (!res.ok || !res.body) {
      const wait = Number(res.headers.get("retry-after"));
      if (res.status === 429) restingUntil.set(id, Date.now() + (Number.isFinite(wait) && wait > 0 ? wait * 1000 : 60_000));
      console.error(`[ask] ${id} refused: ${res.status} ${(await res.text().catch(() => "")).slice(0, 160)}`);
      continue;
    }
    const first = await firstText(res.body);
    if (!first) {
      console.error(`[ask] ${id} answered with nothing`);
      continue;
    }
    return first;
  }
  return null;
}

/**
 * Turns the provider's server-sent events into plain text, and waits for the
 * first words before committing to this model (an empty answer tries the next).
 */
async function firstText(body: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array> | null> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const next = async (): Promise<string | null> => {
    for (;;) {
      const nl = buffer.indexOf("\n");
      if (nl >= 0) {
        const line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return null;
        try {
          const text = JSON.parse(data)?.choices?.[0]?.delta?.content;
          if (typeof text === "string" && text) return text;
        } catch {}
        continue;
      }
      const { value, done } = await reader.read();
      if (done) return null;
      buffer += decoder.decode(value, { stream: true });
    }
  };

  let opening: string | null;
  try {
    opening = await next();
  } catch {
    return null;
  }
  if (!opening) return null;
  // Drop any leading blank lines from the first piece.
  opening = opening.replace(/^\s+/, "");
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (opening) controller.enqueue(encoder.encode(opening));
    },
    async pull(controller) {
      try {
        const text = await next();
        if (text === null) controller.close();
        else controller.enqueue(encoder.encode(text));
      } catch {
        controller.close();
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}
