// Client-side "bring your own AI" support.
//
// When a user configures an OpenAI-compatible endpoint (base URL + API key +
// model), AI calls are relayed through our same-origin server route instead of
// going directly from the browser. This avoids provider CORS blocks (OpenRouter,
// OpenAI, Groq, Together, etc.) while keeping the key browser-stored only.
//
// The endpoint must implement POST {baseUrl}/chat/completions with the OpenAI
// chat-completions schema.

const KEY = "plyrxio:custom-ai:v3";
const LEGACY_KEYS = ["plyrxio:custom-ai:v2", "plyrxio:custom-ai:v1"];

export type AiFeature = "summary" | "chat" | "translate" | "speakers";

export type CustomAiConfig = {
  enabled: boolean;
  baseUrl: string; // e.g. https://api.openai.com/v1
  apiKey: string;
  model: string; // default model used when a feature has no override
  models: Partial<Record<AiFeature, string>>;
  backupModels: Partial<Record<AiFeature, string>>;
};

// Curated free OpenRouter models with sensible defaults per feature.
export const OPENROUTER_FREE_MODELS: Array<{ id: string; label: string; good: AiFeature[] }> = [
  { id: "google/gemini-2.0-flash-exp:free", label: "Gemini 2.0 Flash (free)", good: ["summary", "chat", "translate", "speakers"] },
  { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B (free)", good: ["summary", "chat", "translate"] },
  { id: "deepseek/deepseek-chat-v3.1:free", label: "DeepSeek V3.1 (free)", good: ["summary", "chat", "translate"] },
  { id: "deepseek/deepseek-r1:free", label: "DeepSeek R1 (free)", good: ["summary", "chat"] },
  { id: "qwen/qwen-2.5-72b-instruct:free", label: "Qwen 2.5 72B (free)", good: ["summary", "chat", "translate"] },
  { id: "mistralai/mistral-small-3.2-24b-instruct:free", label: "Mistral Small 3.2 (free)", good: ["summary", "chat", "translate"] },
  { id: "nvidia/nemotron-nano-9b-v2:free", label: "Nemotron Nano 9B (free)", good: ["chat", "translate"] },
  { id: "google/gemma-3-27b-it:free", label: "Gemma 3 27B (free)", good: ["summary", "chat", "translate"] },
];

export const OPENROUTER_DEFAULTS: Record<AiFeature, { primary: string; backup: string }> = {
  translate: { primary: "google/gemini-2.0-flash-exp:free", backup: "qwen/qwen-2.5-72b-instruct:free" },
  summary:   { primary: "deepseek/deepseek-chat-v3.1:free", backup: "google/gemini-2.0-flash-exp:free" },
  chat:      { primary: "meta-llama/llama-3.3-70b-instruct:free", backup: "google/gemini-2.0-flash-exp:free" },
  speakers:  { primary: "google/gemini-2.0-flash-exp:free", backup: "mistralai/mistral-small-3.2-24b-instruct:free" },
};

export const DEFAULT_CUSTOM_AI: CustomAiConfig = {
  enabled: false,
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: "",
  model: OPENROUTER_DEFAULTS.summary.primary,
  models: {
    summary: OPENROUTER_DEFAULTS.summary.primary,
    chat: OPENROUTER_DEFAULTS.chat.primary,
    translate: OPENROUTER_DEFAULTS.translate.primary,
    speakers: OPENROUTER_DEFAULTS.speakers.primary,
  },
  backupModels: {
    summary: OPENROUTER_DEFAULTS.summary.backup,
    chat: OPENROUTER_DEFAULTS.chat.backup,
    translate: OPENROUTER_DEFAULTS.translate.backup,
    speakers: OPENROUTER_DEFAULTS.speakers.backup,
  },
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
    let raw = window.localStorage.getItem(KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        const v = window.localStorage.getItem(k);
        if (v) { raw = v; break; }
      }
    }
    if (!raw) return DEFAULT_CUSTOM_AI;
    const parsed = JSON.parse(raw) as Partial<CustomAiConfig>;
    return {
      ...DEFAULT_CUSTOM_AI,
      ...parsed,
      models: { ...DEFAULT_CUSTOM_AI.models, ...(parsed.models ?? {}) },
      backupModels: { ...DEFAULT_CUSTOM_AI.backupModels, ...(parsed.backupModels ?? {}) },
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

export function backupModelForFeature(cfg: CustomAiConfig, feature: AiFeature): string | null {
  const backup = cfg.backupModels?.[feature]?.trim();
  return backup || null;
}

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

async function callOnce(cfg: CustomAiConfig, messages: ChatMsg[], model: string, json: boolean): Promise<string> {
  const res = await fetch("/api/public/custom-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey, model, messages, json }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    content?: string;
    error?: string;
    upstreamStatus?: number;
  };
  if (!res.ok || body.ok === false || body.error) {
    const status = body.upstreamStatus ?? res.status;
    const err = new Error(body.error || `Custom AI ${status}`);
    (err as Error & { status?: number }).status = status;
    throw err;
  }
  return body.content ?? "";
}

function parseMaybeJson<T>(content: string): T {
  if (!content) throw new Error("Custom AI returned an empty response.");
  try {
    return JSON.parse(content) as T;
  } catch {
    const cleaned = content
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    // Try to grab the first JSON object/array in the string.
    const match = cleaned.match(/[{[][\s\S]*[}\]]/);
    return JSON.parse(match ? match[0] : cleaned) as T;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls the user's custom AI with automatic fallback:
 *   primary model  → retry once → backup model → retry once → default model.
 * Retries fire on 429, 5xx, and network-level failures.
 */
export async function callCustomAiJson<T = unknown>(
  cfg: CustomAiConfig,
  messages: ChatMsg[],
  feature?: AiFeature,
): Promise<T> {
  const primary = feature ? modelForFeature(cfg, feature) : cfg.model;
  const backup = feature ? backupModelForFeature(cfg, feature) : null;
  const candidates = Array.from(new Set([primary, backup, cfg.model].filter(Boolean) as string[]));

  let lastErr: unknown = new Error("Custom AI failed.");
  for (const model of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const content = await callOnce(cfg, messages, model, true);
        return parseMaybeJson<T>(content);
      } catch (err) {
        lastErr = err;
        const status = (err as { status?: number }).status ?? 0;
        const retryable = status === 429 || status >= 500 || status === 0;
        if (!retryable) break; // don't retry auth/validation errors on same model
        if (attempt === 0) await sleep(600);
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Custom AI failed.");
}

/** Lightweight diagnostic call used by the "Test AI" button. */
export async function testCustomAi(
  cfg: CustomAiConfig,
  feature: AiFeature,
  sample?: string,
): Promise<{ ok: true; model: string; reply: string } | { ok: false; error: string }> {
  const model = modelForFeature(cfg, feature);
  const text = (sample || "The quick brown fox jumps over the lazy dog.").slice(0, 400);
  const prompt =
    feature === "translate"
      ? `Translate to Spanish. Return JSON: { "text": string }.\n\n${text}`
      : `Summarize in one short sentence. Return JSON: { "text": string }.\n\n${text}`;
  try {
    const out = await callCustomAiJson<{ text?: string }>(
      cfg,
      [
        { role: "system", content: "Return ONLY valid JSON." },
        { role: "user", content: prompt },
      ],
      feature,
    );
    return { ok: true, model, reply: (out.text ?? "").toString().slice(0, 240) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Test failed." };
  }
}
