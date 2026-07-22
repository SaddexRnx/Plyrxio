// Client-side "bring your own AI" support.
//
// When a user configures an OpenAI-compatible endpoint (base URL + API key +
// model), AI calls are relayed through our same-origin server route instead of
// going directly from the browser. This avoids provider CORS blocks (OpenRouter,
// OpenAI, Groq, Together, etc.) while keeping the key browser-stored only.
//
// The endpoint must implement POST {baseUrl}/chat/completions with the OpenAI
// chat-completions schema.

const KEY = "plyrxio:custom-ai:v2";
const LEGACY_KEY = "plyrxio:custom-ai:v1";

export type AiFeature = "summary" | "chat" | "translate" | "speakers";

export type CustomAiConfig = {
  enabled: boolean;
  baseUrl: string; // e.g. https://api.openai.com/v1
  apiKey: string;
  model: string; // default model used when a feature has no override
  models: Partial<Record<AiFeature, string>>;
};

export const DEFAULT_CUSTOM_AI: CustomAiConfig = {
  enabled: false,
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: "",
  model: "google/gemini-2.0-flash-exp:free",
  models: {},
};

export const FEATURE_LABELS: Record<AiFeature, string> = {
  summary: "Summary / chapters",
  chat: "Video chat",
  translate: "Subtitle translation",
  speakers: "Speaker labels",
};

export function loadCustomAi(): CustomAiConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_AI;
  try {
    const raw =
      window.localStorage.getItem(KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return DEFAULT_CUSTOM_AI;
    const parsed = JSON.parse(raw) as Partial<CustomAiConfig>;
    return {
      ...DEFAULT_CUSTOM_AI,
      ...parsed,
      models: { ...(parsed.models ?? {}) },
    };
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

export function modelForFeature(cfg: CustomAiConfig, feature: AiFeature): string {
  const override = cfg.models?.[feature]?.trim();
  return override || cfg.model;
}

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

export async function callCustomAiJson<T = unknown>(
  cfg: CustomAiConfig,
  messages: ChatMsg[],
  feature?: AiFeature,
): Promise<T> {
  const model = feature ? modelForFeature(cfg, feature) : cfg.model;
  const res = await fetch("/api/public/custom-ai", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      baseUrl: cfg.baseUrl,
      apiKey: cfg.apiKey,
      model,
      messages,
      json: true,
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    content?: string;
    error?: string;
    upstreamStatus?: number;
  };
  if (!res.ok || json.ok === false || json.error) {
    throw new Error(json.error || `Custom AI ${res.status}: ${res.statusText}`);
  }
  const content = json.content ?? "";
  if (!content) throw new Error("Custom AI returned an empty response.");
  try {
    return JSON.parse(content) as T;
  } catch {
    // Some models wrap JSON in fences; strip and retry.
    const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    return JSON.parse(cleaned) as T;
  }
}
