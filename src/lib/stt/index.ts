// STT provider abstraction. Providers implement the same async interface so
// callers (subtitleResolver) can pick one deterministically based on device.
import type { SubtitleCue } from "@/lib/captions";
import type { DeviceProfile } from "@/lib/deviceProfile";

export type SttProviderId = "browser-whisper" | "server-lovable" | "custom-openai";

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

type UserPref = { sttProvider?: SttProviderId | "auto" };

// Deterministic routing rule:
//   strong device + no override → browser-whisper (0 cost)
//   otherwise                    → server-lovable
export async function pickSttProvider(
  device: DeviceProfile,
  userPref: UserPref = {},
): Promise<SttProvider> {
  const forced = userPref.sttProvider && userPref.sttProvider !== "auto" ? userPref.sttProvider : null;
  const load = async (id: SttProviderId): Promise<SttProvider> => {
    switch (id) {
      case "browser-whisper":  return (await import("./browserWhisper")).browserWhisperProvider;
      case "server-lovable":   return (await import("./serverLovable")).serverLovableProvider;
      case "custom-openai":    return (await import("./serverLovable")).serverLovableProvider; // routes through custom-ai proxy
    }
  };

  if (forced) {
    const p = await load(forced);
    if (await p.isAvailable(device)) return p;
  }
  if (device.tier === "strong") {
    const p = await load("browser-whisper");
    if (await p.isAvailable(device)) return p;
  }
  return load("server-lovable");
}

export const STT_PROVIDER_LABELS: Record<SttProviderId, string> = {
  "browser-whisper": "Browser (free, on-device)",
  "server-lovable":  "Cloud (Lovable AI, gpt-4o-mini-transcribe)",
  "custom-openai":   "Custom OpenAI-compatible",
};
