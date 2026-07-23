// Unified entry point enforcing the Phase 3 rule:
//   If ANY cues already exist for a video (HTML tracks, embedded, uploaded, cached),
//   NEVER run STT. Translation-only path saves 100% of transcription cost.
import type { SubtitleCue } from "@/lib/captions";
import type { DeviceProfile } from "@/lib/deviceProfile";
import { getDeviceProfile } from "@/lib/deviceProfile";
import { pickSttProvider, type SttProviderId, type SttResult } from "@/lib/stt";

export type ResolveInput = {
  existingCues: SubtitleCue[];
  audio?: Blob | null;
  durationSec?: number;
  preferredLang?: string;
  userSttPref?: SttProviderId | "auto";
  device?: DeviceProfile;
  onProgress?: (p: { done: number; total: number; note?: string }) => void;
  signal?: AbortSignal;
};

export type ResolveResult =
  | { source: "existing"; cues: SubtitleCue[]; provider: null; usage: null }
  | { source: "stt"; cues: SubtitleCue[]; provider: SttProviderId; usage: SttResult["usage"] };

/**
 * Returns existing cues if any are present; otherwise runs STT via the
 * device-appropriate provider. Never runs STT when cues already exist.
 */
export async function resolveSubtitles(input: ResolveInput): Promise<ResolveResult> {
  if (input.existingCues.length > 0) {
    return { source: "existing", cues: input.existingCues, provider: null, usage: null };
  }
  if (!input.audio || !input.durationSec) {
    return { source: "existing", cues: [], provider: null, usage: null };
  }
  const device = input.device ?? await getDeviceProfile();
  const provider = await pickSttProvider(device, { sttProvider: input.userSttPref });
  const res = await provider.transcribe(input.audio, input.durationSec, {
    language: input.preferredLang,
    onProgress: input.onProgress,
    signal: input.signal,
  });
  return { source: "stt", cues: res.cues, provider: res.provider, usage: res.usage };
}
