// SPDX-License-Identifier: MIT
// Translates one batch of subtitle lines. Used by the player (through
// translateLines, which adds a per-visitor limit) and by the job worker, which
// has to get through long videos without being stopped by that limit.
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createAiGatewayProvider, getBuiltInAiConfig } from "./ai-gateway.server";
import { assertBuiltinAiAllowed } from "./aiBudget.server";

export type TranslateInput = {
  lines: string[];
  targetLang: string;
  targetLabel: string;
  sourceLang?: string;
  glossary?: Array<{ source: string; target: string }>;
};

function aiErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/payment required|402|credits?/i.test(message))
    return "Built-in AI is unavailable. Add your own API key in the player ✨ AI settings.";
  if (/too many requests|429|rate.?limit/i.test(message))
    return "AI is rate limited. Please retry in a moment.";
  return message || "AI translation failed.";
}

export async function translateBatch(
  data: TranslateInput,
): Promise<{ lines: string[]; error?: string }> {
  const key = assertBuiltinAiAllowed();

  const gateway = createAiGatewayProvider(key);
  const { textModel } = getBuiltInAiConfig(key);
  const schema = z.object({ lines: z.array(z.string()) });
  const glossaryBlock =
    data.glossary && data.glossary.length > 0
      ? `\nGlossary (use these exact translations wherever the source appears, preserving case and inflection where possible):\n${data.glossary.map((e) => `- "${e.source}" → "${e.target}"`).join("\n")}\n`
      : "";
  const prompt = `Translate every subtitle line to ${data.targetLabel} (${data.targetLang}). Preserve meaning, tone, brevity, order, and exactly ${data.lines.length} lines. Source language: ${data.sourceLang ?? "auto"}.${glossaryBlock}\nReturn JSON shaped like { "lines": string[] }.\nLines: ${JSON.stringify(data.lines)}`;
  try {
    const { output } = await generateText({
      model: gateway(textModel),
      maxRetries: 0,
      output: Output.object({ schema }),
      system:
        "You are a professional subtitle translator. Return only valid JSON matching the requested structured result.",
      prompt,
    });
    return { lines: normalize(output.lines, data.lines) };
  } catch (error) {
    if (!NoObjectGeneratedError.isInstance(error)) {
      return { lines: data.lines, error: aiErrorMessage(error) };
    }
    return { lines: normalize(parseFallback(error.text ?? ""), data.lines) };
  }
}

function parseFallback(text: string): string[] {
  try {
    const parsed = JSON.parse(text) as { lines?: unknown };
    return Array.isArray(parsed.lines) ? parsed.lines.map(String) : [];
  } catch {
    return [];
  }
}

function normalize(output: string[], source: string[]) {
  const out = [...output];
  while (out.length < source.length) out.push(source[out.length]);
  out.length = source.length;
  return out;
}
