// SPDX-License-Identifier: MIT
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { createAiGatewayProvider, getBuiltInAiConfig } from "./ai-gateway.server";
import { assertBuiltinAiAllowed, assertPublicAiRateLimit } from "./aiBudget.server";
import { formatTranscript } from "./videoAiFormat.server";

function aiErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/payment required|402|credits?/i.test(message)) {
    return "Built-in AI is unavailable. Open the ✨ AI settings inside the player and add your own API key (e.g. free OpenRouter) to continue.";
  }
  if (/too many requests|429|rate.?limit/i.test(message)) {
    return "AI is rate limited right now. Please wait a moment, then try again.";
  }
  return message || "AI request failed. Please try again.";
}

const CueSchema = z.object({
  start: z.number(),
  end: z.number(),
  text: z.string(),
});

const SummarizeInput = z.object({
  title: z.string().optional(),
  cues: z.array(CueSchema).min(1).max(4000),
  duration: z.number().optional(),
});

export const summarizeVideo = createServerFn({ method: "POST" })
  .validator((data: unknown) => SummarizeInput.parse(data))
  .handler(async ({ data }) => {
    await assertPublicAiRateLimit("summarize", { limit: 10, windowMs: 60_000 });
    const key = assertBuiltinAiAllowed();
    const gateway = createAiGatewayProvider(key);
    const transcript = formatTranscript(data.cues);
    const schema = z.object({
      tldr: z.string(),
      chapters: z
        .array(
          z.object({
            seconds: z.number(),
            label: z.string(),
          }),
        )
        .max(12),
      actionItems: z.array(z.string()).max(8),
    });
    const prompt = `Analyze this video transcript${data.title ? ` titled "${data.title}"` : ""} and return:
- tldr: a concise 2-4 sentence summary of what happens.
- chapters: 3-8 key moments with a numeric "seconds" (into the video) and short "label" (max 6 words). Base timestamps on the [mm:ss] markers.
- actionItems: 0-5 short imperative takeaways (empty array if none).

Transcript:
${transcript}`;
    try {
      const { output } = await generateText({
        model: gateway(getBuiltInAiConfig(key).textModel),
        maxRetries: 0,
        output: Output.object({ schema }),
        system:
          "You analyze video transcripts. Return only the requested structured JSON. Timestamps must be valid seconds within the video.",
        prompt,
      });
      const clampedDuration =
        data.duration && Number.isFinite(data.duration) ? data.duration : Infinity;
      const chapters = (output.chapters ?? [])
        .filter((c) => Number.isFinite(c.seconds) && c.seconds >= 0 && c.seconds <= clampedDuration)
        .sort((a, b) => a.seconds - b.seconds);
      return {
        tldr: output.tldr ?? "",
        chapters,
        actionItems: output.actionItems ?? [],
      };
    } catch (error) {
      if (!NoObjectGeneratedError.isInstance(error)) {
        return { tldr: "", chapters: [], actionItems: [], error: aiErrorMessage(error) };
      }
      return { tldr: "", chapters: [], actionItems: [] };
    }
  });

const ChatInput = z.object({
  title: z.string().optional(),
  cues: z.array(CueSchema).min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().min(1).max(4000),
      }),
    )
    .max(30),
  question: z.string().min(1).max(2000),
});

export const chatWithVideo = createServerFn({ method: "POST" })
  .validator((data: unknown) => ChatInput.parse(data))
  .handler(async ({ data }) => {
    await assertPublicAiRateLimit("chat", { limit: 20, windowMs: 60_000 });
    const key = assertBuiltinAiAllowed();
    const gateway = createAiGatewayProvider(key);
    const transcript = formatTranscript(data.cues);
    const schema = z.object({
      reply: z.string(),
      seekSeconds: z.number().nullable(),
    });
    const history = data.history
      .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.text}`)
      .join("\n");
    const prompt = `You are answering questions about a video${data.title ? ` titled "${data.title}"` : ""} using only its transcript. If the answer is not supported by the transcript, say so briefly.

When your reply refers to a specific moment, set "seekSeconds" to the timestamp (in seconds) of that moment; otherwise set it to null. Keep replies under 120 words.

Return JSON shaped like { "reply": string, "seekSeconds": number | null }.

Transcript (timestamps are seconds into the video):
${transcript}

Conversation so far:
${history || "(new conversation)"}

User: ${data.question}
Assistant:`;
    try {
      const { output } = await generateText({
        model: gateway(getBuiltInAiConfig(key).textModel),
        maxRetries: 0,
        output: Output.object({ schema }),
        system:
          "You answer questions about a video strictly from its transcript. Be concise and cite timestamps when relevant.",
        prompt,
      });
      const seek =
        output.seekSeconds != null && Number.isFinite(output.seekSeconds) && output.seekSeconds >= 0
          ? output.seekSeconds
          : null;
      return { reply: output.reply ?? "", seekSeconds: seek };
    } catch (error) {
      if (!NoObjectGeneratedError.isInstance(error)) {
        return { reply: aiErrorMessage(error), seekSeconds: null, error: true };
      }
      return { reply: "Sorry — I couldn't generate a response for that.", seekSeconds: null };
    }
  });

// ---- Inferred speaker labels ---------------------------------------------
// gpt-4o-mini-transcribe does not diarize, so we ask an LLM to segment the
// transcript into likely speakers based on style/turn-taking cues.
const SpeakerInput = z.object({
  cues: z.array(CueSchema).min(2).max(2000),
  title: z.string().optional(),
});

export const inferSpeakers = createServerFn({ method: "POST" })
  .validator((data: unknown) => SpeakerInput.parse(data))
  .handler(async ({ data }) => {
    await assertPublicAiRateLimit("speakers", { limit: 10, windowMs: 60_000 });
    const key = assertBuiltinAiAllowed();
    const gateway = createAiGatewayProvider(key);
    const transcript = data.cues
      .map((c, i) => `${i}: ${c.text.replace(/\s+/g, " ").trim()}`)
      .join("\n");
    const schema = z.object({
      speakerCount: z.number().int().min(1).max(8),
      labels: z.array(z.string()).max(8),
      // One 0-based speaker index per cue, in the same order as input.
      assignments: z.array(z.number().int().min(0).max(7)),
    });
    const prompt = `You are labeling likely speakers in a video transcript. The lines are indexed 0..${data.cues.length - 1}${data.title ? ` from "${data.title}"` : ""}.

Guess how many distinct speakers there are (1-8) using turn-taking, addressing, tone, and question/answer patterns. Then assign each cue to exactly one speaker index (0-based). Prefer short, human-friendly labels like "Host", "Guest", "Narrator", "Speaker 2". If only one person is speaking, return speakerCount=1 and all zeros.

Transcript:
${transcript}`;
    try {
      const { output } = await generateText({
        model: gateway(getBuiltInAiConfig(key).textModel),
        maxRetries: 0,
        output: Output.object({ schema }),
        system:
          "You infer speakers from a transcript. Return exactly one assignment per input line, in order.",
        prompt,
      });
      const assignments = output.assignments.slice(0, data.cues.length);
      while (assignments.length < data.cues.length) assignments.push(0);
      const count = Math.max(1, Math.min(output.speakerCount, 8));
      const labels = (output.labels ?? []).slice(0, count);
      while (labels.length < count) labels.push(`Speaker ${labels.length + 1}`);
      return { speakerCount: count, labels, assignments };
    } catch (error) {
      return {
        speakerCount: 1,
        labels: ["Speaker"],
        assignments: data.cues.map(() => 0),
      };
    }
  });
