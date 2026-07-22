import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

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

function formatTranscript(cues: z.infer<typeof CueSchema>[], maxChars = 14000) {
  const lines: string[] = [];
  let total = 0;
  for (const c of cues) {
    const m = Math.floor(c.start / 60);
    const s = Math.floor(c.start % 60);
    const line = `[${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}] ${c.text.replace(/\s+/g, " ").trim()}`;
    if (total + line.length + 1 > maxChars) {
      lines.push("[transcript truncated]");
      break;
    }
    lines.push(line);
    total += line.length + 1;
  }
  return lines.join("\n");
}

export const summarizeVideo = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => SummarizeInput.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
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
        model: gateway("google/gemini-3.6-flash"),
        output: Output.object({ schema }),
        system:
          "You analyze video transcripts. Return only the requested structured JSON. Timestamps must be valid seconds within the video.",
        prompt,
      });
      const clampedDuration = data.duration && Number.isFinite(data.duration) ? data.duration : Infinity;
      const chapters = (output.chapters ?? [])
        .filter((c) => Number.isFinite(c.seconds) && c.seconds >= 0 && c.seconds <= clampedDuration)
        .sort((a, b) => a.seconds - b.seconds);
      return {
        tldr: output.tldr ?? "",
        chapters,
        actionItems: output.actionItems ?? [],
      };
    } catch (error) {
      if (!NoObjectGeneratedError.isInstance(error)) throw error;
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
  .inputValidator((data: unknown) => ChatInput.parse(data))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);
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

Transcript (timestamps are seconds into the video):
${transcript}

Conversation so far:
${history || "(new conversation)"}

User: ${data.question}
Assistant:`;
    try {
      const { output } = await generateText({
        model: gateway("google/gemini-3.6-flash"),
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
      if (!NoObjectGeneratedError.isInstance(error)) throw error;
      return { reply: "Sorry — I couldn't generate a response for that.", seekSeconds: null };
    }
  });
