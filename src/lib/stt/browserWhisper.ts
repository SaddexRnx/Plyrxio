// Browser-local STT via @xenova/transformers (Whisper Tiny).
// Model + wasm/webgpu runtime are lazy-loaded on first use (~40MB, cached in IndexedDB).
// The transformers dependency is optional at build time: if it isn't installed
// or fails to load, isAvailable() returns false and callers fall back cleanly
// to the server provider — nothing breaks.
import type { SttProvider, SttResult } from "./index";
import type { SubtitleCue } from "@/lib/captions";

const MODEL_ID = "Xenova/whisper-tiny";
let pipelinePromise: Promise<((...args: unknown[]) => Promise<unknown>) | null> | null = null;

async function loadPipeline() {
  if (pipelinePromise) return pipelinePromise;
  pipelinePromise = (async () => {
    try {
      // Dynamic import guarded by a var to prevent Vite from statically
      // resolving the module when it isn't installed.
      const modName = "@xenova/transformers";
      const mod: { pipeline: (...a: unknown[]) => Promise<unknown> } = await import(/* @vite-ignore */ modName);
      const pipe = await mod.pipeline("automatic-speech-recognition", MODEL_ID);
      return pipe as unknown as (...a: unknown[]) => Promise<unknown>;
    } catch (e) {
      console.info("[browserWhisper] unavailable, falling back", (e as Error).message);
      return null;
    }
  })();
  return pipelinePromise;
}

export const browserWhisperProvider: SttProvider = {
  id: "browser-whisper",
  name: "Browser Whisper Tiny (on-device)",
  costPerMinuteCredits: 0,
  async isAvailable(device) {
    if (device.tier !== "strong" && device.tier !== "medium") return false;
    const pipe = await loadPipeline();
    return !!pipe;
  },
  async transcribe(audio, durationSec, opts): Promise<SttResult> {
    const pipe = await loadPipeline();
    if (!pipe) throw new Error("Browser Whisper not available on this device.");
    opts.onProgress?.({ done: 0, total: 1, note: "Running Whisper on-device" });

    // Decode audio → Float32Array @ 16kHz mono for Whisper.
    const arrayBuf = await audio.arrayBuffer();
    const ctx = new AudioContext({ sampleRate: 16000 });
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const mono = decoded.numberOfChannels > 1
      ? mixdown(decoded)
      : decoded.getChannelData(0);
    await ctx.close();

    const out = await pipe(mono, {
      return_timestamps: "word",
      language: opts.language,
      chunk_length_s: 30,
      stride_length_s: 5,
    }) as { chunks?: { text: string; timestamp: [number, number] }[]; text?: string };

    opts.onProgress?.({ done: 1, total: 1 });
    const chunks = out.chunks ?? [];
    const cues: SubtitleCue[] = chunks.map((c, i) => ({
      id: `bw-${i}`,
      startTime: c.timestamp[0] ?? 0,
      endTime: c.timestamp[1] ?? (c.timestamp[0] ?? 0) + 2,
      text: c.text.trim(),
      language: opts.language ?? "auto",
      source: "browser_ai" as const,
      confidence: 0.85,
    })).filter((c) => c.text.length > 0);


    return {
      cues,
      language: opts.language ?? "auto",
      provider: "browser-whisper",
      usage: { minutes: durationSec / 60, estimatedCredits: 0 },
    };
  },
};

function mixdown(buf: AudioBuffer): Float32Array {
  const len = buf.length;
  const out = new Float32Array(len);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) out[i] += data[i] / buf.numberOfChannels;
  }
  return out;
}
