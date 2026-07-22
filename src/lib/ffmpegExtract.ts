// Client-only helper to extract embedded text subtitle tracks from a media
// container (MP4/MKV/WebM/MOV) using ffmpeg.wasm. Single-threaded core is
// loaded from unpkg on demand — no COOP/COEP headers required, but the first
// call downloads ~30 MB. Only text-based codecs (subrip, ass, mov_text,
// webvtt) can be converted; bitmap subs (PGS/VobSub) are surfaced separately
// so the UI can offer STT or a subtitle-file upload as a fallback.

import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { parseSubtitleFile, type Cue } from "@/lib/captions";

export type EmbeddedTrack = {
  index: number;
  codec: string;
  lang: string;
  title: string;
  cues: Cue[];
};

export type BitmapTrack = {
  index: number;
  codec: string;
  lang: string;
  title: string;
};

export type ExtractResult = {
  tracks: EmbeddedTrack[];
  bitmap: BitmapTrack[];
};

export class ExtractError extends Error {
  code: "aborted" | "no-tracks" | "bitmap-only" | "too-large" | "unknown";
  bitmap?: BitmapTrack[];
  constructor(
    code: ExtractError["code"],
    message: string,
    extra?: { bitmap?: BitmapTrack[] },
  ) {
    super(message);
    this.code = code;
    this.bitmap = extra?.bitmap;
  }
}

const CORE_VERSION = "0.12.10";
const CORE_BASE = `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/umd`;

let ffmpegPromise: Promise<FFmpeg> | null = null;

async function getFFmpeg(): Promise<FFmpeg> {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      const { toBlobURL } = await import("@ffmpeg/util");
      const ff = new FFmpeg();
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
        toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
      ]);
      await ff.load({ coreURL, wasmURL });
      return ff;
    })().catch((e) => {
      ffmpegPromise = null;
      throw e;
    });
  }
  return ffmpegPromise;
}

// Terminate the shared instance so a new call starts fresh. Called on cancel.
export async function resetFFmpeg() {
  const p = ffmpegPromise;
  ffmpegPromise = null;
  if (!p) return;
  try {
    const ff = await p;
    ff.terminate();
  } catch {
    /* noop */
  }
}

const TEXT_CODECS = new Set(["subrip", "srt", "ass", "ssa", "mov_text", "webvtt", "vtt"]);

// Parse ffmpeg -i stderr for `Stream #0:X(eng): Subtitle: subrip (default)` lines.
function parseStreams(log: string): { index: number; codec: string; lang: string; title: string }[] {
  const out: { index: number; codec: string; lang: string; title: string }[] = [];
  const re = /Stream #0:(\d+)(?:\[[^\]]*\])?(?:\(([^)]+)\))?:\s+Subtitle:\s+([a-z0-9_]+)/i;
  const lines = log.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = re.exec(lines[i]);
    if (!m) continue;
    const index = Number(m[1]);
    const lang = (m[2] ?? "und").toLowerCase();
    const codec = m[3].toLowerCase();
    let title = "";
    for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
      const t = /^\s+title\s*:\s*(.+)$/i.exec(lines[j]);
      if (t) {
        title = t[1].trim();
        break;
      }
      if (/^\s+Stream #/i.test(lines[j])) break;
    }
    out.push({ index, codec, lang, title });
  }
  return out;
}

async function fetchAsBytes(url: string, signal?: AbortSignal): Promise<Uint8Array> {
  const tryOnce = async (u: string) => {
    const r = await fetch(u, { signal });
    if (!r.ok) throw new Error(`fetch ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  };
  try {
    return await tryOnce(url);
  } catch {
    return await tryOnce(`/api/public/media-proxy?url=${encodeURIComponent(url)}`);
  }
}

export type ExtractProgress = (info: { phase: string; ratio?: number }) => void;

export async function extractEmbeddedSubtitles(
  source: File | string,
  opts: { signal?: AbortSignal; onProgress?: ExtractProgress } = {},
): Promise<ExtractResult> {
  const { signal, onProgress } = opts;
  const bail = () => {
    if (signal?.aborted) throw new ExtractError("aborted", "Cancelled.");
  };

  onProgress?.({ phase: "Loading extractor" });
  bail();
  const ff = await getFFmpeg();
  bail();

  // Cancel by terminating the shared instance mid-run.
  const onAbort = () => {
    try { ff.terminate(); } catch { /* noop */ }
    ffmpegPromise = null;
  };
  signal?.addEventListener("abort", onAbort, { once: true });

  let logBuffer = "";
  const logHandler = ({ message }: { message: string }) => { logBuffer += message + "\n"; };
  ff.on("log", logHandler);

  const progressHandler = ({ progress }: { progress: number }) => {
    onProgress?.({ phase: "Extracting subtitle stream", ratio: Math.max(0, Math.min(1, progress)) });
  };
  ff.on("progress", progressHandler);

  try {
    onProgress?.({ phase: typeof source === "string" ? "Downloading media" : "Reading file" });
    const bytes =
      typeof source === "string"
        ? await fetchAsBytes(source, signal)
        : new Uint8Array(await source.arrayBuffer());
    bail();

    if (bytes.byteLength > 900 * 1024 * 1024) {
      throw new ExtractError("too-large", "File is over 900 MB — trim locally first.");
    }

    const input = "input.bin";
    await ff.writeFile(input, bytes);
    bail();

    onProgress?.({ phase: "Scanning for subtitle streams" });
    logBuffer = "";
    try {
      await ff.exec(["-hide_banner", "-i", input]);
    } catch {
      // Expected — no output specified.
    }
    bail();
    const streams = parseStreams(logBuffer);
    if (streams.length === 0) {
      throw new ExtractError("no-tracks", "No embedded subtitle tracks found in this file.");
    }

    const tracks: EmbeddedTrack[] = [];
    const bitmap: BitmapTrack[] = [];
    for (let i = 0; i < streams.length; i++) {
      const s = streams[i];
      bail();
      if (!TEXT_CODECS.has(s.codec)) {
        bitmap.push(s);
        continue;
      }
      onProgress?.({
        phase: `Extracting stream #${s.index} (${s.lang})`,
        ratio: i / streams.length,
      });
      const out = `sub_${s.index}.vtt`;
      try {
        await ff.exec([
          "-hide_banner", "-i", input,
          "-map", `0:${s.index}`,
          "-c:s", "webvtt",
          "-y", out,
        ]);
        const raw = await ff.readFile(out);
        const text =
          typeof raw === "string" ? raw : new TextDecoder("utf-8").decode(raw as Uint8Array);
        const cues = parseSubtitleFile(text, out);
        if (cues.length > 0) tracks.push({ ...s, cues });
        try { await ff.deleteFile(out); } catch { /* noop */ }
      } catch {
        // Skip this stream, keep going.
      }
    }

    try { await ff.deleteFile(input); } catch { /* noop */ }

    if (tracks.length === 0 && bitmap.length > 0) {
      throw new ExtractError(
        "bitmap-only",
        `Only ${bitmap.length} bitmap subtitle track(s) found (${bitmap.map((b) => b.codec).join(", ")}). Those need OCR.`,
        { bitmap },
      );
    }
    if (tracks.length === 0) {
      throw new ExtractError("no-tracks", "No usable text subtitle tracks found.");
    }

    return { tracks, bitmap };
  } finally {
    ff.off("log", logHandler);
    ff.off("progress", progressHandler);
    signal?.removeEventListener("abort", onAbort);
  }
}

// Detect text tracks already exposed by the browser via HTML5 <track>.
export function readHtml5TextTracks(video: HTMLVideoElement): EmbeddedTrack[] {
  const out: EmbeddedTrack[] = [];
  const tracks = video.textTracks;
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    if (t.kind !== "subtitles" && t.kind !== "captions") continue;
    const cues = t.cues;
    if (!cues || cues.length === 0) continue;
    const parsed: Cue[] = [];
    for (let j = 0; j < cues.length; j++) {
      const c = cues[j] as VTTCue;
      const text = (c.text ?? "").replace(/<[^>]+>/g, "").trim();
      if (!text) continue;
      parsed.push({ start: c.startTime, end: c.endTime, text });
    }
    if (parsed.length > 0) {
      out.push({
        index: i,
        codec: "html5",
        lang: t.language || "und",
        title: t.label || "Embedded track",
        cues: parsed,
      });
    }
  }
  return out;
}
