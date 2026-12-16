// Unified AI client: uses the user's own OpenAI-compatible endpoint when
// configured, otherwise falls back to the built-in AI server functions.

import { callCustomAiJson, isCustomAiActive, loadCustomAi } from "./customAi";
import type { Cue } from "./captions";

export type SummaryResult = {
  tldr: string;
  chapters: Array<{ seconds: number; label: string }>;
  actionItems: string[];
  error?: string;
};

export type ChatResult = {
  reply: string;
  seekSeconds: number | null;
  error?: boolean;
};

export type SpeakerResult = {
  speakerCount: number;
  labels: string[];
  assignments: number[];
};

export type TranslateResult = {
  lines: string[];
  error?: string;
};

export type GlossaryEntry = { source: string; target: string };

function formatTranscriptForPrompt(cues: Cue[]): string {
  return cues
    .map((c) => {
      const m = Math.floor(c.start / 60);
      const s = Math.floor(c.start % 60);
      const ts = `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}]`;
      return `${ts} ${c.text.replace(/\s+/g, " ").trim()}`;
    })
    .join("\n");
}

export async function runTranslate(
  serverFn: (args: {
    data: {
      lines: string[];
      targetLang: string;
      targetLabel: string;
      sourceLang?: string;
      glossary?: GlossaryEntry[];
    };
  }) => Promise<TranslateResult>,
  args: {
    lines: string[];
    targetLang: string;
    targetLabel: string;
    sourceLang?: string;
    glossary?: GlossaryEntry[];
  },
): Promise<TranslateResult> {
  const cfg = loadCustomAi();
  if (!isCustomAiActive(cfg)) return serverFn({ data: args });

  const glossaryBlock =
    args.glossary && args.glossary.length > 0
      ? `\nGlossary (use these EXACT translations for the given source phrases, matching case/inflection where reasonable):\n${args.glossary.map((e) => `- "${e.source}" → "${e.target}"`).join("\n")}\n`
      : "";
  const system =
    "You are a professional subtitle translator. Return ONLY valid JSON and keep the exact same number and order of lines. Honor any provided glossary strictly.";
  const prompt = `Translate every subtitle line to ${args.targetLabel} (${args.targetLang}). Preserve meaning, tone, brevity, and line order. Source language: ${args.sourceLang ?? "auto"}.${glossaryBlock}

Return JSON: { "lines": string[] } with exactly ${args.lines.length} lines.

Lines:
${JSON.stringify(args.lines)}`;
  try {
    const out = await callCustomAiJson<TranslateResult>(
      cfg,
      [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      "translate",
    );
    const lines = Array.isArray(out.lines) ? out.lines.map(String) : [];
    while (lines.length < args.lines.length) lines.push(args.lines[lines.length]);
    lines.length = args.lines.length;
    return { lines };
  } catch (err) {
    return {
      lines: args.lines,
      error: err instanceof Error ? err.message : "Custom AI translation failed.",
    };
  }
}

// -------- Summary ----------------------------------------------------------
export async function runSummarize(
  serverFn: (args: {
    data: { title?: string; cues: Cue[]; duration?: number };
  }) => Promise<SummaryResult>,
  args: { title?: string; cues: Cue[]; duration?: number },
): Promise<SummaryResult> {
  const cfg = loadCustomAi();
  if (!isCustomAiActive(cfg)) return serverFn({ data: args });

  const transcript = formatTranscriptForPrompt(args.cues);
  const system =
    "You analyze video transcripts and return ONLY valid JSON matching the schema the user describes. Timestamps must be seconds within the video.";
  const prompt = `Analyze this video transcript${args.title ? ` titled "${args.title}"` : ""} and return a JSON object with exactly these fields:
{
  "tldr": string (2-4 sentence summary),
  "chapters": Array<{ "seconds": number, "label": string (max 6 words) }> (3-8 items),
  "actionItems": string[] (0-5 short imperative takeaways)
}
Base timestamps on the [mm:ss] markers.

Transcript:
${transcript}`;
  try {
    const out = await callCustomAiJson<SummaryResult>(
      cfg,
      [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      "summary",
    );
    const dur = args.duration && Number.isFinite(args.duration) ? args.duration : Infinity;
    const chapters = (out.chapters ?? [])
      .filter((c) => Number.isFinite(c.seconds) && c.seconds >= 0 && c.seconds <= dur)
      .sort((a, b) => a.seconds - b.seconds);
    return {
      tldr: out.tldr ?? "",
      chapters,
      actionItems: out.actionItems ?? [],
    };
  } catch (err) {
    return {
      tldr: "",
      chapters: [],
      actionItems: [],
      error: err instanceof Error ? err.message : "Custom AI request failed.",
    };
  }
}

// -------- Chat -------------------------------------------------------------
export async function runChat(
  serverFn: (args: {
    data: {
      title?: string;
      cues: Cue[];
      history: Array<{ role: "user" | "assistant"; text: string }>;
      question: string;
    };
  }) => Promise<ChatResult>,
  args: {
    title?: string;
    cues: Cue[];
    history: Array<{ role: "user" | "assistant"; text: string }>;
    question: string;
  },
): Promise<ChatResult> {
  const cfg = loadCustomAi();
  if (!isCustomAiActive(cfg)) return serverFn({ data: args });

  const transcript = formatTranscriptForPrompt(args.cues);
  const system =
    "You answer questions about a video strictly from its transcript. Return ONLY valid JSON. Be concise and cite timestamps when relevant.";
  const history = args.history
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
    .join("\n");
  const prompt = `Answer using only this transcript${args.title ? ` from "${args.title}"` : ""}. If not supported, say so briefly.

Return JSON: { "reply": string (<120 words), "seekSeconds": number | null }.
Set "seekSeconds" to the timestamp your reply references, else null.

Transcript:
${transcript}

Conversation so far:
${history || "(new conversation)"}

User: ${args.question}`;
  try {
    const out = await callCustomAiJson<ChatResult>(
      cfg,
      [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      "chat",
    );
    const seek =
      out.seekSeconds != null && Number.isFinite(out.seekSeconds) && out.seekSeconds >= 0
        ? out.seekSeconds
        : null;
    return { reply: out.reply ?? "", seekSeconds: seek };
  } catch (err) {
    return {
      reply: err instanceof Error ? err.message : "Custom AI request failed.",
      seekSeconds: null,
      error: true,
    };
  }
}

// -------- Speakers ---------------------------------------------------------
export async function runInferSpeakers(
  serverFn: (args: { data: { title?: string; cues: Cue[] } }) => Promise<SpeakerResult>,
  args: { title?: string; cues: Cue[] },
): Promise<SpeakerResult> {
  const cfg = loadCustomAi();
  if (!isCustomAiActive(cfg)) return serverFn({ data: args });

  const lines = args.cues.map((c, i) => `${i}: ${c.text.replace(/\s+/g, " ").trim()}`).join("\n");
  const system =
    "You infer speakers from a transcript. Return ONLY valid JSON with exactly one assignment per input line.";
  const prompt = `Lines are indexed 0..${args.cues.length - 1}${args.title ? ` from "${args.title}"` : ""}.
Guess how many distinct speakers (1-8), then assign each cue an index (0-based).

Return JSON: { "speakerCount": number, "labels": string[], "assignments": number[] } — assignments length MUST equal ${args.cues.length}.

Transcript:
${lines}`;
  try {
    const out = await callCustomAiJson<SpeakerResult>(
      cfg,
      [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      "speakers",
    );
    const assignments = (out.assignments ?? []).slice(0, args.cues.length);
    while (assignments.length < args.cues.length) assignments.push(0);
    const count = Math.max(1, Math.min(out.speakerCount ?? 1, 8));
    const labels = (out.labels ?? []).slice(0, count);
    while (labels.length < count) labels.push(`Speaker ${labels.length + 1}`);
    return { speakerCount: count, labels, assignments };
  } catch {
    return {
      speakerCount: 1,
      labels: ["Speaker"],
      assignments: args.cues.map(() => 0),
    };
  }
}
