// Browser-local STT via Transformers.js (multilingual Whisper Tiny).
// The model and runtime are lazy-loaded on first use and cached by the browser.
import type { SttProvider, SttResult } from "./index";
import type { SubtitleCue } from "@/lib/captions";

declare const __ORT_VERSION__: string;

const MODEL_ID = "Xenova/whisper-tiny";
const MAX_LOCAL_DURATION_SECONDS = 15 * 60;
const MAX_LOCAL_BYTES = 96 * 1024 * 1024;
let pipelinePromise: Promise<((...args: unknown[]) => Promise<unknown>) | null> | null = null;

async function loadPipeline() {
  if (pipelinePromise) return pipelinePromise;
  pipelinePromise = (async () => {
    try {
      const mod = (await import("@huggingface/transformers")) as unknown as {
        pipeline: (...a: unknown[]) => Promise<unknown>;
        env: { backends: { onnx: { wasm?: { wasmPaths?: string } } } };
      };
      // The runtime is 26 MB, over the size limit of our host, so it comes from a CDN.
      const wasm = mod.env.backends.onnx.wasm;
      if (wasm) {
        wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${__ORT_VERSION__}/dist/`;
      }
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
    if (durationSec > MAX_LOCAL_DURATION_SECONDS || audio.size > MAX_LOCAL_BYTES) {
      throw new Error(
        "On-device captions support recordings up to 15 minutes or 96 MB. Use cloud processing for longer media.",
      );
    }
    const pipe = await loadPipeline();
    if (!pipe) throw new Error("Browser Whisper not available on this device.");
    opts.onProgress?.({ done: 0, total: 1, note: "Running Whisper on-device" });

    // Decode audio → Float32Array @ 16kHz mono for Whisper.
    const arrayBuf = await audio.arrayBuffer();
    const ctx = new AudioContext({ sampleRate: 16000 });
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const mono = decoded.numberOfChannels > 1 ? mixdown(decoded) : decoded.getChannelData(0);
    await ctx.close();

    const out = (await pipe(mono, {
      // Phrase-level timestamps. "word" needs a special model export and fails with
      // this one, which silently pushed every caption job to the paid service.
      return_timestamps: true,
      language: opts.language,
      chunk_length_s: 30,
      stride_length_s: 5,
    })) as { chunks?: { text: string; timestamp: [number, number] }[]; text?: string };

    opts.onProgress?.({ done: 1, total: 1 });
    const chunks = out.chunks ?? [];
    const cues: SubtitleCue[] = chunks
      .map((c, i) => ({
        id: `bw-${i}`,
        startTime: c.timestamp[0] ?? 0,
        endTime: c.timestamp[1] ?? (c.timestamp[0] ?? 0) + 2,
        text: c.text.trim(),
        language: opts.language ?? "auto",
        source: "browser_ai" as const,
        confidence: 0.85,
      }))
      .filter((c) => c.text.length > 0);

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
