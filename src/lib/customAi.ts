// Client-side "bring your own AI" support.
//
// When a user configures an OpenAI-compatible endpoint (base URL + API key +
// model), AI calls are relayed through our same-origin server route instead of
// going directly from the browser. This avoids provider CORS blocks (OpenRouter,
// OpenAI, Groq, Together, etc.) while keeping the key browser-stored only.
//
// The endpoint must implement POST {baseUrl}/chat/completions with the OpenAI
// chat-completions schema.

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
  const res = await fetch("/api/public/custom-ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      baseUrl: cfg.baseUrl,
      apiKey: cfg.apiKey,
      model: cfg.model,
      messages,
      json: true,
    }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Custom AI ${res.status}: ${res.statusText}`);
  }
  const json = (await res.json()) as { content?: string };
  const content = json.content ?? "";
  try {
    return JSON.parse(content) as T;
  } catch {
    // Some models wrap JSON in fences; strip and retry.
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    return JSON.parse(cleaned) as T;
  }
}
