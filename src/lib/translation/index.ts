// Translation provider abstraction. Preserves cue timestamps, order, and count.
// LLM only rewrites the .text field; mismatched batches fall back to per-cue calls.
import type { SubtitleCue } from "@/lib/captions";
import type { Glossary } from "@/lib/glossary";
import { translateLines } from "@/lib/translate.functions";

export type TranslationProviderId = "lovable-gemini" | "custom-openrouter";

export type TranslateOpts = {
  from?: string;
  to: string;
  glossary?: Glossary;
  onProgress?: (p: { done: number; total: number }) => void;
  signal?: AbortSignal;
};

export type TranslateUsage = { tokensIn: number; tokensOut: number; estimatedCredits: number };

export type TranslateResult = {
  cues: SubtitleCue[];
  provider: TranslationProviderId;
  usage: TranslateUsage;
};

const BATCH_SIZE = 40;

// Gemini 2.5 Flash ≈ $0.075/1M in, $0.30/1M out. Convert to credits (100/$).
const GEMINI_IN_PER_1K  = 0.0000075;
const GEMINI_OUT_PER_1K = 0.00003;

export async function translateCuesWithProvider(
  cues: SubtitleCue[],
  opts: TranslateOpts,
): Promise<TranslateResult> {
  if (cues.length === 0) {
    return { cues: [], provider: "lovable-gemini", usage: { tokensIn: 0, tokensOut: 0, estimatedCredits: 0 } };
  }
  const glossaryEntries = opts.glossary
    ? Object.entries(opts.glossary).map(([source, target]) => ({ source, target }))
    : undefined;

  const out: SubtitleCue[] = [];
  let tokensIn = 0, tokensOut = 0;

  for (let i = 0; i < cues.length; i += BATCH_SIZE) {
    if (opts.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const batch = cues.slice(i, i + BATCH_SIZE);
    const texts = batch.map((c) => c.text);

    let translated: string[];
    try {
      const res = await translateLines({
        data: { lines: texts, targetLang: opts.to, targetLabel: opts.to, sourceLang: opts.from, glossary: glossaryEntries },
      });
      if (res.error) throw new Error(res.error);
      translated = res.lines ?? [];
      if (translated.length !== batch.length) throw new Error("Length mismatch");
      tokensIn  += estTokens(texts.join("\n"));
      tokensOut += estTokens(translated.join("\n"));
    } catch {
      translated = [];
      for (const t of texts) {
        try {
          const r = await translateLines({ data: { lines: [t], targetLang: opts.to, targetLabel: opts.to, sourceLang: opts.from } });
          if (r.error) throw new Error(r.error);
          translated.push(r.lines?.[0] ?? t);
          tokensIn  += estTokens(t);
          tokensOut += estTokens(r.lines?.[0] ?? t);
        } catch { translated.push(t); }
      }
    }


    batch.forEach((c, k) => out.push({
      ...c,
      text: translated[k] ?? c.text,
      language: opts.to,
      source: c.source,
    }));
    opts.onProgress?.({ done: Math.min(i + BATCH_SIZE, cues.length), total: cues.length });
  }

  const estimatedCredits = (tokensIn / 1000) * GEMINI_IN_PER_1K + (tokensOut / 1000) * GEMINI_OUT_PER_1K;
  return { cues: out, provider: "lovable-gemini", usage: { tokensIn, tokensOut, estimatedCredits } };
}

function estTokens(s: string): number {
  // Rough approximation — 1 token ≈ 4 chars. Good enough for cost display.
  return Math.ceil(s.length / 4);
}
