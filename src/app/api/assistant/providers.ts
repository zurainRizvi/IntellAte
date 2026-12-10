/**
 * The owner's free LLM setup, as OpenAI-compatible endpoints read from env.
 * Order: a custom endpoint (e.g. the Mac's own model through a tunnel), then
 * Groq's free tier, then Cloudflare Workers AI's free tier. Gemini is left out
 * on purpose: its free tier may use prompts for training, and visitors' names
 * and dates should not go there.
 */
export type Provider = { name: string; label: string; url: string; key?: string; models: string[] };

const list = (v: string | undefined, fallback: string[]) =>
  v ? v.split(",").map((s) => s.trim()).filter(Boolean) : fallback;

export function providers(): Provider[] {
  const out: Provider[] = [];
  const env = process.env;
  if (env.INTELLATE_LLM_BASE_URL && env.INTELLATE_LLM_MODEL) {
    out.push({
      name: "custom",
      label: "IntellAte AI",
      url: `${env.INTELLATE_LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`,
      key: env.INTELLATE_LLM_API_KEY,
      models: list(env.INTELLATE_LLM_MODEL, []),
    });
  }
  if (env.GROQ_API_KEY) {
    out.push({
      name: "groq",
      label: "IntellAte AI",
      url: "https://api.groq.com/openai/v1/chat/completions",
      key: env.GROQ_API_KEY,
      models: list(env.GROQ_MODELS, ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]),
    });
  }
  if (env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_API_TOKEN) {
    out.push({
      name: "cloudflare",
      label: "IntellAte AI",
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID)}/ai/v1/chat/completions`,
      key: env.CLOUDFLARE_API_TOKEN,
      models: list(env.CLOUDFLARE_MODELS, ["@cf/openai/gpt-oss-120b", "@cf/openai/gpt-oss-20b"]),
    });
  }
  return out;
}

type Msg = { role: "system" | "user" | "assistant"; content: string };

/** Try each provider/model in turn; return the first text answer. */
export async function complete(messages: Msg[]): Promise<{ text: string; provider: string; model: string } | null> {
  const timeout = Number(process.env.INTELLATE_LLM_TIMEOUT_MS ?? 20000);
  for (const p of providers()) {
    for (const model of p.models) {
      for (const jsonMode of [true, false]) {
        try {
          const res = await fetch(p.url, {
            method: "POST",
            headers: { "content-type": "application/json", ...(p.key ? { authorization: `Bearer ${p.key}` } : {}) },
            body: JSON.stringify({
              model,
              messages,
              temperature: 0.4,
              max_tokens: 1400,
              ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
              ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
            }),
            signal: AbortSignal.timeout(timeout),
            cache: "no-store",
          });
          if (res.status === 400 && jsonMode) continue; // retry this model without JSON mode
          if (!res.ok) break; // busy, out of free allowance, or down: next model
          const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
          const text = data.choices?.[0]?.message?.content;
          if (text) return { text, provider: p.name, model };
          break;
        } catch {
          break;
        }
      }
    }
  }
  return null;
}
