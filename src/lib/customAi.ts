// Client-side "bring your own AI" support.
//
// When a user configures an OpenAI-compatible endpoint (base URL + API key +
// model), all AI calls (summary, chat, speaker inference) are made directly
// from the browser to that endpoint instead of going through Lovable's AI
// Gateway. This means the user pays their own provider and never hits the
// workspace credit ceiling.
//
// The endpoint must implement POST {baseUrl}/chat/completions with the OpenAI
// schema (messages, response_format json_object).

const KEY = "plyrxio:custom-ai:v1";

export type CustomAiConfig = {
  enabled: boolean;
  baseUrl: string; // e.g. https://api.openai.com/v1
  apiKey: string;
  model: string; // e.g. gpt-4o-mini
};

export const DEFAULT_CUSTOM_AI: CustomAiConfig = {
  enabled: false,
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "gpt-4o-mini",
};

export function loadCustomAi(): CustomAiConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_AI;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_CUSTOM_AI;
    return { ...DEFAULT_CUSTOM_AI, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CUSTOM_AI;
  }
}

export function saveCustomAi(cfg: Partial<CustomAiConfig>) {
  if (typeof window === "undefined") return;
  try {
    const merged = { ...loadCustomAi(), ...cfg };
    window.localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
}

export function isCustomAiActive(cfg = loadCustomAi()): boolean {
  return cfg.enabled && !!cfg.apiKey.trim() && !!cfg.baseUrl.trim() && !!cfg.model.trim();
}

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

export async function callCustomAiJson<T = unknown>(
  cfg: CustomAiConfig,
  messages: ChatMsg[],
): Promise<T> {
  const base = cfg.baseUrl.replace(/\/+$/, "");
  const url = `${base}/chat/completions`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages,
      response_format: { type: "json_object" },
      temperature: 0.4,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Custom AI ${res.status}: ${text.slice(0, 200) || res.statusText}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = json.choices?.[0]?.message?.content ?? "";
  try {
    return JSON.parse(content) as T;
  } catch {
    // Some models wrap JSON in fences; strip and retry.
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    return JSON.parse(cleaned) as T;
  }
}
