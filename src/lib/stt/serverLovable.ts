// Server-side STT via the existing /api/public/transcribe SSE proxy.
// Wraps the same endpoint PlayerContainer already uses, but through the
// provider abstraction so subtitleResolver can switch providers uniformly.
import type { SttProvider, SttResult } from "./index";
import type { SubtitleCue, SubtitleCueSource } from "@/lib/captions";
import { distributeTextAsCues } from "@/lib/captions";

// ~$0.006/min via gpt-4o-mini-transcribe ≈ 0.6 credits/min (100 credits/$1).
const COST_PER_MINUTE_CREDITS = 0.6;

export const serverLovableProvider: SttProvider = {
  id: "server-lovable",
  name: "Lovable AI (gpt-4o-mini-transcribe)",
  costPerMinuteCredits: COST_PER_MINUTE_CREDITS,
  async isAvailable() { return true; },
  async transcribe(audio, durationSec, opts): Promise<SttResult> {
    const form = new FormData();
    const ext = extensionForMime(audio.type);
    form.append("file", audio, `audio.${ext}`);
    opts.onProgress?.({ done: 0, total: 1, note: "Uploading audio" });

    const res = await fetch("/api/public/transcribe", { method: "POST", body: form, signal: opts.signal });
    if (!res.ok || !res.body) {
      const msg = (await res.text().catch(() => "")) || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    const text = await readTranscriptStream(res.body);
    opts.onProgress?.({ done: 1, total: 1 });

    const cues: SubtitleCue[] = distributeTextAsCues(text, durationSec).map((c, i) => ({
      id: `stt-${i}`,
      startTime: c.start,
      endTime: c.end,
      text: c.text,
      language: opts.language ?? "auto",
      source: "whisper" as SubtitleCueSource,
    }));

    const minutes = durationSec / 60;
    return {
      cues,
      language: opts.language ?? "auto",
      provider: "server-lovable",
      usage: { minutes, estimatedCredits: minutes * COST_PER_MINUTE_CREDITS },
    };
  },
};

async function readTranscriptStream(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const evt = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      for (const line of evt.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const j = JSON.parse(payload) as { type?: string; delta?: string; text?: string };
          if (j.type === "transcript.text.delta" && j.delta) full += j.delta;
          else if (j.type === "transcript.text.done" && j.text) full = j.text;
        } catch { /* ignore */ }
      }
    }
  }
  return full.trim();
}

function extensionForMime(mime: string): string {
  const base = mime.split(";")[0];
  return ({ "audio/webm": "webm", "audio/mp4": "mp4", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/wave": "wav" } as Record<string, string>)[base] ?? "wav";
}
