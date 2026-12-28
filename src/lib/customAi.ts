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

// OpenRouter's own router: it picks a free model that is online right now.
export const FREE_ROUTER = "openrouter/free";

export const DEFAULT_CUSTOM_AI: CustomAiConfig = {
  enabled: false,
  baseUrl: "https://openrouter.ai/api/v1",
  apiKey: "",
  model: FREE_ROUTER,
  models: {},
  backupModels: {},
};

export const FEATURE_LABELS: Record<AiFeature, string> = {
  summary: "Summary / chapters",
  chat: "Video chat",
  translate: "Subtitle translation",
  speakers: "Speaker labels",
};

// On an embed, AI calls go through the site owner's key. That setting lives in
// memory only, so watching somebody's embed never replaces the key a visitor
// saved for themselves.
let embedConfig: CustomAiConfig | null = null;
let embedParentHost: string | null = null;

export function setEmbedAi(cfg: CustomAiConfig | null, parentHost: string | null = null) {
  embedConfig = cfg;
  embedParentHost = parentHost;
}

const isEmbedKey = (key: string) => key.startsWith("__embed");

export function loadCustomAi(): CustomAiConfig {
  if (typeof window === "undefined") return DEFAULT_CUSTOM_AI;
  if (embedConfig) return embedConfig;
  const own = loadOwnAi();
  // Older versions saved embed keys here by mistake. They belong to someone else.
  return isEmbedKey(own.apiKey) ? DEFAULT_CUSTOM_AI : own;
}

function loadOwnAi(): CustomAiConfig {
  try {
    let raw = window.localStorage.getItem(KEY);
    if (!raw) {
      for (const k of LEGACY_KEYS) {
        const v = window.localStorage.getItem(k);
        if (v) {
          raw = v;
          break;
        }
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
    const merged = { ...loadOwnAi(), ...cfg };
    if (isEmbedKey(merged.apiKey)) return; // still the owner's key: nothing of the visitor's to save
    embedConfig = null; // the visitor chose their own key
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

async function callOnce(
  cfg: CustomAiConfig,
  messages: ChatMsg[],
  model: string,
  json: boolean,
): Promise<string> {
  const res = await fetch("/api/public/custom-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      baseUrl: cfg.baseUrl,
      apiKey: cfg.apiKey,
      model,
      messages,
      json,
      ...(isEmbedKey(cfg.apiKey) && embedParentHost ? { parentHost: embedParentHost } : {}),
    }),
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
  // Free models get retired often; this one keeps old saved settings working.
  const lastResort = /openrouter\.ai/i.test(cfg.baseUrl) ? FREE_ROUTER : null;
  const candidates = Array.from(
    new Set([primary, backup, cfg.model, lastResort].filter(Boolean) as string[]),
  );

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
