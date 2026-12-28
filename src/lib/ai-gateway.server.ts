import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

import { TEXT_MODEL, workersAiFetch } from "./workers-ai.server";

export type BuiltInAiConfig = {
  baseURL: string;
  headers: Record<string, string>;
  textModel: string;
  transcriptionModel: string;
  /** Set when the AI runs next to the app instead of behind a web address. */
  fetch?: typeof fetch;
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
  // No provider set: use the open models that run on Cloudflare next to the app.
  return {
    baseURL: "https://workers-ai.internal/v1",
    headers: {},
    textModel: TEXT_MODEL,
    transcriptionModel: "whisper",
    fetch: workersAiFetch,
  };
}

export function createAiGatewayProvider(apiKey: string) {
  const config = getBuiltInAiConfig(apiKey);
  return createOpenAICompatible({
    name: "plyrxio",
    baseURL: config.baseURL,
    headers: config.headers,
    ...(config.fetch ? { fetch: config.fetch } : {}),
  });
}
