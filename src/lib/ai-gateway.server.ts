import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export type BuiltInAiConfig = {
  baseURL: string;
  headers: Record<string, string>;
  textModel: string;
  transcriptionModel: string;
};

export function getBuiltInAiConfig(apiKey: string): BuiltInAiConfig {
  const compatibleBaseUrl = process.env.PLYRXIO_AI_BASE_URL?.replace(/\/+$/, "");
  if (compatibleBaseUrl) {
    return {
      baseURL: compatibleBaseUrl,
      headers: { Authorization: `Bearer ${apiKey}` },
      textModel: process.env.PLYRXIO_TEXT_MODEL || "gpt-5-mini",
      transcriptionModel: process.env.PLYRXIO_TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe",
    };
  }
  const useDirectOpenAi = process.env.PLYRXIO_AI_PROVIDER === "openai";
  if (useDirectOpenAi) {
    return {
      baseURL: "https://api.openai.com/v1",
      headers: { Authorization: `Bearer ${apiKey}` },
      textModel: process.env.PLYRXIO_TEXT_MODEL || "gpt-4o-mini",
      transcriptionModel: process.env.PLYRXIO_TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe",
    };
  }
  // Fallback used while the site is hosted on Lovable. Set PLYRXIO_AI_PROVIDER or
  // PLYRXIO_AI_BASE_URL (above) to use your own provider instead.
  return {
    baseURL: "https://ai.gateway.lovable.dev/v1",
    headers: {
      "Lovable-API-Key": apiKey,
      "X-Lovable-AIG-SDK": "vercel-ai-sdk",
    },
    textModel: "google/gemini-3-flash-preview",
    transcriptionModel: "openai/gpt-4o-mini-transcribe",
  };
}

export function createAiGatewayProvider(apiKey: string) {
  const config = getBuiltInAiConfig(apiKey);
  return createOpenAICompatible({
    name: "plyrxio",
    baseURL: config.baseURL,
    headers: config.headers,
  });
}
