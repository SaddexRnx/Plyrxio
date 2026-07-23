// Server-side STT via Lovable AI Gateway (openai/gpt-4o-mini-transcribe).
// Wraps the existing videoAi server function so the provider surface stays uniform.
import type { SttProvider, SttResult } from "./index";
import type { SubtitleCue } from "@/lib/captions";
import { transcribeAudioBlob } from "@/lib/videoAi.functions";

// $0.006/min ≈ 0.6 credits/min at 100 credits/$1 (approximation for dashboard display).
const COST_PER_MINUTE_CREDITS = 0.6;

export const serverLovableProvider: SttProvider = {
  id: "server-lovable",
  name: "Lovable AI (gpt-4o-mini-transcribe)",
  costPerMinuteCredits: COST_PER_MINUTE_CREDITS,
  async isAvailable() { return true; },
  async transcribe(audio, durationSec, opts): Promise<SttResult> {
    const buf = new Uint8Array(await audio.arrayBuffer());
    const b64 = btoa(String.fromCharCode(...buf));
    opts.onProgress?.({ done: 0, total: 1, note: "Uploading audio" });
    const res = await transcribeAudioBlob({
      data: { audioBase64: b64, mime: audio.type || "audio/wav", language: opts.language },
    });
    opts.onProgress?.({ done: 1, total: 1 });
    const cues: SubtitleCue[] = (res.cues ?? []).map((c, i) => ({
      id: `stt-${i}`,
      startTime: c.start,
      endTime: c.end,
      text: c.text,
      language: res.language ?? opts.language ?? "auto",
      source: "whisper",
    }));
    const minutes = durationSec / 60;
    return {
      cues,
      language: res.language ?? opts.language ?? "auto",
      provider: "server-lovable",
      usage: { minutes, estimatedCredits: minutes * COST_PER_MINUTE_CREDITS },
    };
  },
};
