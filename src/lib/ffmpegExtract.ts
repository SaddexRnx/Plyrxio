// Client-only helper to extract embedded text subtitle tracks from a media
// container (MP4/MKV/WebM/MOV) using ffmpeg.wasm. Single-threaded core is
// loaded from unpkg on demand — no COOP/COEP headers required, but the first
// call downloads ~30 MB. Only text-based codecs (subrip, ass, mov_text,
// webvtt) can be converted; bitmap subs (PGS/VobSub) are surfaced separately
// so the UI can offer STT or a subtitle-file upload as a fallback.

import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { parseSubtitleFile, type Cue } from "@/lib/captions";
import {
  FFMPEG_CONFIG,
  coreAssetUrls,
  initialDiagnostics,
  actionableHint,
  type FFmpegDiagnostics,
  type CdnId,
} from "@/lib/ffmpegConfig";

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
  constructor(code: ExtractError["code"], message: string, extra?: { bitmap?: BitmapTrack[] }) {
    super(message);
    this.code = code;
    this.bitmap = extra?.bitmap;
  }
}

// ---------- Diagnostics store (observable) ----------
let diagnostics: FFmpegDiagnostics = { ...initialDiagnostics };
const diagListeners = new Set<(d: FFmpegDiagnostics) => void>();

function setDiag(patch: Partial<FFmpegDiagnostics>) {
  diagnostics = { ...diagnostics, ...patch };
  for (const l of diagListeners) l(diagnostics);
}
export function getFFmpegDiagnostics(): FFmpegDiagnostics {
  return diagnostics;
}
export function subscribeFFmpegDiagnostics(fn: (d: FFmpegDiagnostics) => void): () => void {
  diagListeners.add(fn);
  fn(diagnostics);
  return () => diagListeners.delete(fn);
}

// ---------- CDN-switching fetch with recording ----------
async function fetchWithCdnSwitch(
  buildUrl: (base: string) => string,
  mime: string,
  toBlobURL: (u: string, m: string) => Promise<string>,
  phase: "core" | "wasm" | "worker",
  signal: AbortSignal,
): Promise<{ url: string; cdn: CdnId }> {
  const errors: string[] = [];
  for (const cdn of FFMPEG_CONFIG.cdns) {
    if (signal.aborted) throw new Error("aborted");
    const src = buildUrl(cdn.base);
    try {
      const url = await toBlobURL(src, mime);
      return { url, cdn: cdn.id };
    } catch (e) {
      errors.push(`${cdn.id}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const message = `All CDNs failed for ${phase}. ${errors.join(" | ")}`;
  setDiag({
    lastError: { phase, message, hint: actionableHint(phase, message) },
  });
  throw new Error(message);
}

let ffmpegPromise: Promise<FFmpeg> | null = null;

async function loadOnce(): Promise<FFmpeg> {
  const started = performance.now();
  setDiag({ status: "loading", attempts: diagnostics.attempts + 1, lastError: null });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FFMPEG_CONFIG.loadTimeoutMs);
  try {
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const { toBlobURL } = await import("@ffmpeg/util");
    const ff = new FFmpeg();

    const [core, wasm] = await Promise.all([
      fetchWithCdnSwitch(
        (b) => coreAssetUrls(b).coreJs,
        "text/javascript",
        toBlobURL,
        "core",
        controller.signal,
      ),
      fetchWithCdnSwitch(
        (b) => coreAssetUrls(b).coreWasm,
        "application/wasm",
        toBlobURL,
        "wasm",
        controller.signal,
      ),
    ]);

    setDiag({ coreCdn: core.cdn, wasmCdn: wasm.cdn });

    try {
      // The worker comes from our own bundle. It is a module worker, so the core
      // has to be the ESM build: the UMD one dies with "Cannot find module".
      await ff.load({ coreURL: core.url, wasmURL: wasm.url });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setDiag({ lastError: { phase: "load", message: msg, hint: actionableHint("load", msg) } });
      throw new Error(`ffmpeg load() failed: ${msg}`);
    }

    // On-load self-check — trivial command to confirm the Worker responds.
    try {
      await ff.exec(["-version"]);
      setDiag({ selfCheck: "ok" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setDiag({
        selfCheck: "failed",
        lastError: { phase: "selfcheck", message: msg, hint: actionableHint("selfcheck", msg) },
      });
      throw new Error(`ffmpeg self-check failed: ${msg}`);
    }

    setDiag({
      status: "ready",
      loadedAt: Date.now(),
      loadMs: Math.round(performance.now() - started),
    });
    return ff;
  } catch (e) {
    setDiag({ status: "error" });
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

async function getFFmpeg(): Promise<FFmpeg> {
  if (!ffmpegPromise) {
    ffmpegPromise = loadOnce().catch((e) => {
      ffmpegPromise = null;
      throw e;
    });
  }
  return ffmpegPromise;
}

// Terminate the shared instance so a new call starts fresh. Called on cancel
// and by the Retry button.
export async function resetFFmpeg() {
  const p = ffmpegPromise;
  ffmpegPromise = null;
  setDiag({ status: "idle", selfCheck: "unknown" });
  if (!p) return;
  try {
    const ff = await p;
    ff.terminate();
  } catch {
    /* noop */
  }
}

// One-click "Retry ffmpeg load" — resets state, forces a fresh load, and
// runs the self-check. Returns the diagnostics snapshot after the attempt.
export async function retryFFmpegLoad(): Promise<FFmpegDiagnostics> {
  await resetFFmpeg();
  try {
    await getFFmpeg();
  } catch {
    /* diagnostics already captured */
  }
  return getFFmpegDiagnostics();
}

// Explicit self-check (used after retry from UI when caller only wants a status).
export async function runFFmpegSelfCheck(): Promise<boolean> {
  try {
    const ff = await getFFmpeg();
    await ff.exec(["-version"]);
    setDiag({ selfCheck: "ok" });
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    setDiag({
      selfCheck: "failed",
      lastError: { phase: "selfcheck", message: msg, hint: actionableHint("selfcheck", msg) },
    });
    return false;
  }
}

const TEXT_CODECS = new Set(["subrip", "srt", "ass", "ssa", "mov_text", "webvtt", "vtt"]);

// Parse ffmpeg -i output. Normal logs say `Stream #0:2(eng): Subtitle: subrip`,
// the debug logs that ffmpeg.wasm prints say `Stream #0:2(eng), 0, 1/1000: Subtitle: subrip`.
export function parseStreams(
  log: string,
): { index: number; codec: string; lang: string; title: string }[] {
  const out: { index: number; codec: string; lang: string; title: string }[] = [];
  const re =
    /Stream #0:(\d+)(?:\[[^\]]*\])?(?:\(([^)]+)\))?(?:,[^:]*)?:\s+Subtitle:\s+([a-z0-9_]+)/i;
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
  } catch (e) {
    if (signal?.aborted) throw new ExtractError("aborted", "Cancelled.");
    // Our proxy only takes web addresses; a local file has nothing to fall back to.
    if (!/^https?:/i.test(url)) throw e;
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
    try {
      ff.terminate();
    } catch {
      /* noop */
    }
    ffmpegPromise = null;
  };
  signal?.addEventListener("abort", onAbort, { once: true });

  let logBuffer = "";
  const logHandler = ({ message }: { message: string }) => {
    logBuffer += message + "\n";
  };
  ff.on("log", logHandler);

  const progressHandler = ({ progress }: { progress: number }) => {
    onProgress?.({
      phase: "Extracting subtitle stream",
      ratio: Math.max(0, Math.min(1, progress)),
    });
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
          "-hide_banner",
          "-i",
          input,
          "-map",
          `0:${s.index}`,
          "-c:s",
          "webvtt",
          "-y",
          out,
        ]);
        const raw = await ff.readFile(out);
        const text =
          typeof raw === "string" ? raw : new TextDecoder("utf-8").decode(raw as Uint8Array);
        const cues = parseSubtitleFile(text, out);
        if (cues.length > 0) tracks.push({ ...s, cues });
        try {
          await ff.deleteFile(out);
        } catch {
          /* noop */
        }
      } catch {
        // Skip this stream, keep going.
      }
    }

    try {
      await ff.deleteFile(input);
    } catch {
      /* noop */
    }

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

// ============================================================
// OCR pipeline for bitmap subtitle tracks (PGS / VobSub / DVB)
// ============================================================
//
// Strategy:
// 1. Render the bitmap subtitle stream onto a black canvas video at low
//    fps for the media's known duration using ffmpeg's `overlay` filter.
// 2. Extract only frames where the overlay content changed (scene filter)
//    as PNGs, letting ffmpeg name them by presentation timestamp.
// 3. OCR each PNG with tesseract.js (lazy-loaded once per session).
// 4. Group consecutive identical text into cues, ending each cue at the
//    next frame's timestamp or the end of the media.
//
// This is best-effort — PGS/VobSub OCR quality varies with font, size,
// and language script. Latin-script languages give the strongest results.

export type OcrProgress = (info: { phase: string; ratio?: number; note?: string }) => void;

type TessWorker = Awaited<ReturnType<typeof import("tesseract.js").createWorker>>;

let tesseractWorkerPromise: Promise<TessWorker> | null = null;
let tesseractLang = "";

async function getTesseract(lang: string): Promise<TessWorker> {
  if (tesseractWorkerPromise && tesseractLang === lang) return tesseractWorkerPromise;
  if (tesseractWorkerPromise) {
    try {
      await (await tesseractWorkerPromise).terminate();
    } catch {
      /* noop */
    }
    tesseractWorkerPromise = null;
  }
  tesseractLang = lang;
  const p = (async () => {
    const { createWorker } = await import("tesseract.js");
    return await createWorker(lang);
  })();
  tesseractWorkerPromise = p;
  try {
    return await p;
  } catch (e) {
    tesseractWorkerPromise = null;
    throw e;
  }
}

// Map ISO-639-1 codes we see in track metadata to tesseract's 3-letter codes.
const TESSERACT_LANG: Record<string, string> = {
  en: "eng",
  eng: "eng",
  fr: "fra",
  fra: "fra",
  fre: "fra",
  es: "spa",
  spa: "spa",
  de: "deu",
  deu: "deu",
  ger: "deu",
  it: "ita",
  ita: "ita",
  pt: "por",
  por: "por",
  nl: "nld",
  nld: "nld",
  dut: "nld",
  ru: "rus",
  rus: "rus",
  ar: "ara",
  ara: "ara",
  ja: "jpn",
  jpn: "jpn",
  ko: "kor",
  kor: "kor",
  zh: "chi_sim",
  chi: "chi_sim",
  "zh-cn": "chi_sim",
  "zh-tw": "chi_tra",
  tr: "tur",
  tur: "tur",
  pl: "pol",
  pol: "pol",
  hi: "hin",
  hin: "hin",
  he: "heb",
  heb: "heb",
  fa: "fas",
  fas: "fas",
  per: "fas",
};

function pickTesseractLang(lang: string): string {
  const k = (lang || "").toLowerCase();
  return TESSERACT_LANG[k] ?? "eng";
}

export async function terminateOcrWorker() {
  const p = tesseractWorkerPromise;
  tesseractWorkerPromise = null;
  if (!p) return;
  try {
    (await p).terminate();
  } catch {
    /* noop */
  }
}

export async function ocrBitmapTrack(
  source: File | string,
  track: BitmapTrack,
  opts: {
    durationSec: number;
    signal?: AbortSignal;
    onProgress?: OcrProgress;
    langHint?: string;
  },
): Promise<Cue[]> {
  const { durationSec, signal, onProgress, langHint } = opts;
  const bail = () => {
    if (signal?.aborted) throw new ExtractError("aborted", "Cancelled.");
  };
  if (!durationSec || !isFinite(durationSec) || durationSec <= 0) {
    throw new ExtractError("unknown", "Unknown media duration — cannot OCR.");
  }

  onProgress?.({ phase: "Loading extractor" });
  bail();
  const ff = await getFFmpeg();
  bail();

  const onAbort = () => {
    try {
      ff.terminate();
    } catch {
      /* noop */
    }
    ffmpegPromise = null;
  };
  signal?.addEventListener("abort", onAbort, { once: true });

  let logBuffer = "";
  const logHandler = ({ message }: { message: string }) => {
    logBuffer += message + "\n";
  };
  ff.on("log", logHandler);

  try {
    onProgress?.({ phase: typeof source === "string" ? "Downloading media" : "Reading file" });
    const bytes =
      typeof source === "string"
        ? await fetchAsBytes(source, signal)
        : new Uint8Array(await source.arrayBuffer());
    bail();

    const input = "ocr_input.bin";
    await ff.writeFile(input, bytes);
    bail();

    // Cap duration for safety — very long files would produce too many frames
    // and blow OCR time. Users can trim locally for full-length OCR.
    const dur = Math.min(durationSec, 3 * 60 * 60);
    const FPS = 2;
    const W = 1280;
    const H = 200;

    onProgress?.({ phase: "Rendering subtitle stream", ratio: 0.05 });
    logBuffer = "";
    // Build the overlay pipeline. `[1:INDEX]` selects the exact stream by
    // absolute index reported during detection. `select='gt(scene,0.01)'`
    // keeps only frames where the rendered subtitle bitmap actually changes.
    // `showinfo` prints per-frame `pts_time:X.XXX` we parse below.
    const filter =
      `[0:v][1:${track.index}]overlay=format=auto:eof_action=pass,` +
      `select='gt(scene\\,0.01)',showinfo`;
    try {
      await ff.exec([
        "-hide_banner",
        "-f",
        "lavfi",
        "-i",
        `color=c=black:s=${W}x${H}:r=${FPS}:d=${dur.toFixed(2)}`,
        "-i",
        input,
        "-filter_complex",
        filter,
        "-fps_mode",
        "vfr",
        "-y",
        "ocr_%05d.png",
      ]);
    } catch (e) {
      throw new ExtractError("unknown", `Failed to render bitmap stream: ${(e as Error).message}`);
    }
    bail();

    // Parse showinfo pts_time per output frame — one line per emitted PNG.
    const ptsMatches = [...logBuffer.matchAll(/pts_time:([\d.]+)/g)];
    const timestamps = ptsMatches.map((m) => Number(m[1])).filter((n) => isFinite(n));
    if (timestamps.length === 0) {
      throw new ExtractError(
        "no-tracks",
        "No subtitle frames were rendered — the stream may be empty.",
      );
    }

    onProgress?.({ phase: "Loading OCR engine", ratio: 0.15 });
    const tessLang = pickTesseractLang(langHint || track.lang);
    const worker = await getTesseract(tessLang);
    bail();

    const cues: Cue[] = [];
    let prevText = "";
    const total = timestamps.length;
    for (let i = 0; i < total; i++) {
      bail();
      const name = `ocr_${String(i + 1).padStart(5, "0")}.png`;
      let png: Uint8Array;
      try {
        png = (await ff.readFile(name)) as Uint8Array;
      } catch {
        continue;
      }
      onProgress?.({
        phase: `OCR frame ${i + 1}/${total}`,
        ratio: 0.15 + 0.8 * (i / total),
      });
      const blob = new Blob([png as unknown as BlobPart], { type: "image/png" });
      let text = "";
      try {
        const res = await worker.recognize(blob);
        text = (res.data.text || "").replace(/\s+\n/g, "\n").trim();
      } catch {
        /* skip frame */
      }
      try {
        await ff.deleteFile(name);
      } catch {
        /* noop */
      }
      if (!text) {
        prevText = "";
        continue;
      }
      const start = timestamps[i];
      const end = timestamps[i + 1] ?? Math.min(start + 5, dur);
      if (text === prevText && cues.length > 0) {
        // Extend previous cue rather than duplicate.
        cues[cues.length - 1].end = end;
        continue;
      }
      cues.push({ start, end, text });
      prevText = text;
    }

    try {
      await ff.deleteFile(input);
    } catch {
      /* noop */
    }

    if (cues.length === 0) {
      throw new ExtractError(
        "no-tracks",
        "OCR produced no readable text. Try a different track or STT.",
      );
    }
    onProgress?.({ phase: "Done", ratio: 1 });
    return cues;
  } finally {
    ff.off("log", logHandler);
    signal?.removeEventListener("abort", onAbort);
  }
}
