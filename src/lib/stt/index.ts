// Shared types for speech-to-text providers.
import type { SubtitleCue } from "@/lib/captions";
import type { DeviceProfile } from "@/lib/deviceProfile";

export type SttProviderId = "browser-whisper" | "server-cloud" | "custom-openai";

export type SttOpts = {
  language?: string;      // ISO-639-1 code, or omit for auto-detect
  onProgress?: (p: { done: number; total: number; note?: string }) => void;
  signal?: AbortSignal;
};

export type SttUsage = { minutes: number; estimatedCredits: number };

export type SttResult = {
  cues: SubtitleCue[];
  language: string;
  provider: SttProviderId;
  usage: SttUsage;
};

export type SttProvider = {
  id: SttProviderId;
  name: string;
  costPerMinuteCredits: number;   // 0 for local
  isAvailable(device: DeviceProfile): Promise<boolean>;
  transcribe(audio: Blob, durationSec: number, opts: SttOpts): Promise<SttResult>;
};

export const STT_PROVIDER_LABELS: Record<SttProviderId, string> = {
  "browser-whisper": "Browser (free, on-device)",
  "server-cloud":  "Cloud (built-in AI, gpt-4o-mini-transcribe)",
  "custom-openai":   "Custom OpenAI-compatible",
};
