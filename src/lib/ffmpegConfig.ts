// Single source of truth for ffmpeg.wasm versions, CDN order, and Worker
// settings. Keep every version pin here so reproducing "the fix that worked"
// on any environment is a one-file diff.

export const FFMPEG_CONFIG = {
  coreVersion: "0.12.10",
  ffmpegVersion: "0.12.15",
  // Priority order: primary CDN first, then fallbacks. Recorded in diagnostics
  // so users/support can see which one actually served the load.
  cdns: [
    { id: "jsdelivr", base: "https://cdn.jsdelivr.net/npm" },
    { id: "unpkg", base: "https://unpkg.com" },
  ],
  workerChunk: "814.ffmpeg.js", // pinned bundle name for @ffmpeg/ffmpeg umd
  loadTimeoutMs: 45_000,
} as const;

export type CdnId = (typeof FFMPEG_CONFIG.cdns)[number]["id"];

export function coreAssetUrls(cdnBase: string) {
  const root = `${cdnBase}/@ffmpeg/core@${FFMPEG_CONFIG.coreVersion}/dist/umd`;
  return {
    coreJs: `${root}/ffmpeg-core.js`,
    coreWasm: `${root}/ffmpeg-core.wasm`,
  };
}

export function workerAssetUrl(cdnBase: string) {
  return `${cdnBase}/@ffmpeg/ffmpeg@${FFMPEG_CONFIG.ffmpegVersion}/dist/umd/${FFMPEG_CONFIG.workerChunk}`;
}

export type FFmpegDiagnostics = {
  status: "idle" | "loading" | "ready" | "error";
  coreCdn: CdnId | null;
  wasmCdn: CdnId | null;
  workerCdn: CdnId | null;
  workerMode: "classWorker" | "default";
  attempts: number;
  loadedAt: number | null;
  loadMs: number | null;
  lastError: {
    message: string;
    phase: "core" | "wasm" | "worker" | "load" | "selfcheck" | "unknown";
    hint?: string;
  } | null;
  selfCheck: "unknown" | "ok" | "failed";
};

export const initialDiagnostics: FFmpegDiagnostics = {
  status: "idle",
  coreCdn: null,
  wasmCdn: null,
  workerCdn: null,
  workerMode: "classWorker",
  attempts: 0,
  loadedAt: null,
  loadMs: null,
  lastError: null,
  selfCheck: "unknown",
};

export function actionableHint(
  phase: FFmpegDiagnostics["lastError"] extends infer T ? T extends { phase: infer P } ? P : never : never,
  message: string,
): string {
  const m = message.toLowerCase();
  if (m.includes("abort") || m.includes("cancel")) return "You cancelled the load — press Retry to try again.";
  if (m.includes("timeout")) return "Network was too slow. Try a different network or press Retry.";
  if (m.includes("failed to fetch") || m.includes("networkerror") || m.includes("load failed")) {
    return "The CDN download was blocked. Check firewall/ad-blocker or switch network, then Retry.";
  }
  if (phase === "worker") return "Worker script failed to init. Retry will reinitialise the Worker.";
  if (phase === "wasm") return "ffmpeg-core.wasm failed. This is usually a CDN or MIME issue — Retry to switch CDN.";
  if (phase === "core") return "ffmpeg-core.js failed. Retry will switch to the fallback CDN.";
  if (phase === "selfcheck") return "Worker loaded but the self-check command failed. Retry, or reload the page.";
  return "Press Retry to re-init ffmpeg. If it keeps failing, hard-reload the page.";
}
