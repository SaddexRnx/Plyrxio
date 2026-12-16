// Unified cue model shared across builtin, extracted, and AI-generated tracks.

export type Cue = { start: number; end: number; text: string };

export type CueSource = "builtin" | "extracted" | "ai";

// -------- Phase 2: unified subtitle cue -----------------------------------
// Extended cue schema used by the universal pipeline. `Cue` (start/end/text)
// stays as the lightweight rendering type; `SubtitleCue` carries the extra
// metadata pipelines need (source, language, confidence). All parsers accept
// and emit `Cue`; `toSubtitleCues()` promotes them to the unified shape.
export type SubtitleCueSource =
  "html_track" | "embedded_subtitle" | "uploaded_file" | "whisper" | "browser_ai";

export type SubtitleCue = {
  id: string;
  startTime: number;
  endTime: number;
  text: string;
  language: string; // ISO code or "und"
  source: SubtitleCueSource;
  confidence?: number; // 0..1 (OCR / STT); omit for text-native tracks.
};

export function toSubtitleCues(
  cues: Cue[],
  meta: { language?: string; source: SubtitleCueSource; confidence?: number; idPrefix?: string },
): SubtitleCue[] {
  const prefix = meta.idPrefix ?? meta.source;
  const language = meta.language || "und";
  return cues.map((c, i) => ({
    id: `${prefix}-${i}`,
    startTime: c.start,
    endTime: c.end,
    text: c.text,
    language,
    source: meta.source,
    confidence: meta.confidence,
  }));
}

// RTL script detection — Arabic, Hebrew, Persian/Urdu, Syriac, Thaana, N'Ko.
// Used by the overlay to switch text-align + direction so captions render
// correctly for Arabic. Purely visual; parsing is unaffected.
const RTL_RE =
  /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u07C0-\u07FF\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

export function isRtlText(text: string): boolean {
  return RTL_RE.test(text);
}

const RTL_LANGS = new Set(["ar", "he", "fa", "ur", "ps", "sd", "ku", "yi", "dv"]);
export function isRtlLang(code: string): boolean {
  return RTL_LANGS.has(code.toLowerCase().split("-")[0]);
}

export function findActiveCueIdx(cues: Cue[], time: number): number {
  if (cues.length === 0) return -1;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (time >= c.start && time < c.end) return i;
  }
  return -1;
}

// Split a plain-text transcript into balanced subtitle-length chunks and
// distribute them evenly across the media duration. Used when the STT model
// returns text-only (no per-segment timestamps).
export function distributeTextAsCues(text: string, duration: number): Cue[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean || !Number.isFinite(duration) || duration <= 0) return [];

  const parts = clean.split(/(?<=[.!?…])\s+/g).filter(Boolean);
  const chunks: string[] = [];
  let buf = "";
  const MAX = 90;
  for (const p of parts) {
    if (!buf) {
      buf = p;
    } else if ((buf + " " + p).length > MAX) {
      chunks.push(buf);
      buf = p;
    } else {
      buf = `${buf} ${p}`;
    }
    while (buf.length > MAX * 1.5) {
      chunks.push(buf.slice(0, MAX));
      buf = buf.slice(MAX).trimStart();
    }
  }
  if (buf) chunks.push(buf);
  if (chunks.length === 0) return [];

  const per = duration / chunks.length;
  return chunks.map((t, i) => ({
    start: Math.max(0, i * per),
    end: Math.min(duration, (i + 1) * per),
    text: t.trim(),
  }));
}

// Parses YouTube JSON3 timed-text payloads.
type Json3Event = {
  tStartMs?: number;
  dDurationMs?: number;
  segs?: { utf8?: string }[];
};

export function parseYouTubeJson3(text: string): Cue[] {
  try {
    const j = JSON.parse(text) as { events?: Json3Event[] };
    const cues: Cue[] = [];
    for (const e of j.events ?? []) {
      if (!e.segs) continue;
      const t = e.segs
        .map((s) => s.utf8 ?? "")
        .join("")
        .replace(/\n/g, " ")
        .trim();
      if (!t) continue;
      const start = (e.tStartMs ?? 0) / 1000;
      const end = start + (e.dDurationMs ?? 2000) / 1000;
      cues.push({ start, end, text: t });
    }
    return cues;
  } catch {
    return [];
  }
}

const TIMESTAMP_RE =
  /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s+-->\s+(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

export function parseWebVtt(text: string): Cue[] {
  const lines = text.split(/\r?\n/);
  const cues: Cue[] = [];
  const toSec = (h?: string, m?: string, s?: string, ms?: string) => {
    return (
      (Number(h ?? 0) || 0) * 3600 +
      (Number(m ?? 0) || 0) * 60 +
      (Number(s ?? 0) || 0) +
      (Number(ms ?? 0) || 0) / 1000
    );
  };
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(TIMESTAMP_RE);
    if (!m) continue;
    const start = toSec(m[1], m[2], m[3], m[4]);
    const end = toSec(m[5], m[6], m[7], m[8]);
    const buf: string[] = [];
    i++;
    while (i < lines.length && lines[i].trim() !== "") {
      buf.push(lines[i]);
      i++;
    }
    const text = buf
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (text) cues.push({ start, end, text });
  }
  return cues;
}

// -------- SubStation Alpha (.ass / .ssa) --------
export function parseAss(text: string): Cue[] {
  const cues: Cue[] = [];
  const lines = text.split(/\r?\n/);
  let format: string[] | null = null;
  let inEvents = false;
  const toSec = (v: string) => {
    // h:mm:ss.cs (centiseconds)
    const m = v.trim().match(/^(\d+):(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
    if (!m) return NaN;
    const cs = m[4] ? Number(m[4].padEnd(2, "0").slice(0, 2)) : 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + cs / 100;
  };
  const clean = (s: string) =>
    s
      .replace(/\{[^}]*\}/g, "") // override tags
      .replace(/\\N|\\n|\\h/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  for (const raw of lines) {
    const line = raw.trim();
    if (/^\[Events\]/i.test(line)) {
      inEvents = true;
      continue;
    }
    if (/^\[/.test(line)) {
      inEvents = false;
      continue;
    }
    if (!inEvents) continue;
    if (/^Format\s*:/i.test(line)) {
      format = line
        .slice(line.indexOf(":") + 1)
        .split(",")
        .map((s) => s.trim().toLowerCase());
      continue;
    }
    if (/^Dialogue\s*:/i.test(line) && format) {
      const parts = line.slice(line.indexOf(":") + 1).split(",");
      const startIdx = format.indexOf("start");
      const endIdx = format.indexOf("end");
      const textIdx = format.indexOf("text");
      if (startIdx < 0 || endIdx < 0 || textIdx < 0) continue;
      const start = toSec(parts[startIdx] ?? "");
      const end = toSec(parts[endIdx] ?? "");
      // Text field can contain commas — rejoin everything from textIdx onward.
      const text = clean(parts.slice(textIdx).join(","));
      if (Number.isFinite(start) && Number.isFinite(end) && text) {
        cues.push({ start, end, text });
      }
    }
  }
  return cues;
}

// -------- TTML / DFXP --------
export function parseTtml(text: string): Cue[] {
  const cues: Cue[] = [];
  const toSec = (v: string): number => {
    const s = v.trim();
    if (!s) return NaN;
    // 00:00:12.500 or 00:00:12:15 (frames)
    let m = s.match(/^(\d+):(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/);
    if (m)
      return (
        Number(m[1]) * 3600 +
        Number(m[2]) * 60 +
        Number(m[3]) +
        (m[4] ? Number(m[4]) / 10 ** m[4].length : 0)
      );
    // 12.5s / 500ms / 5m
    m = s.match(/^([\d.]+)(ms|s|m|h)$/i);
    if (m) {
      const n = Number(m[1]);
      const unit = m[2].toLowerCase();
      if (unit === "ms") return n / 1000;
      if (unit === "s") return n;
      if (unit === "m") return n * 60;
      if (unit === "h") return n * 3600;
    }
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  };
  // Match <p ... begin="..." end="...">inner</p>
  const re = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const attrs = m[1];
    const beginMatch = attrs.match(/\bbegin\s*=\s*["']([^"']+)["']/i);
    const endMatch = attrs.match(/\bend\s*=\s*["']([^"']+)["']/i);
    if (!beginMatch || !endMatch) continue;
    const start = toSec(beginMatch[1]);
    const end = toSec(endMatch[1]);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    const inner = m[2]
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    if (inner) cues.push({ start, end, text: inner });
  }
  return cues;
}

// Parse any supported subtitle upload (SRT, WebVTT, ASS/SSA, TTML/DFXP/XML).
export function parseSubtitleFile(text: string, filename?: string): Cue[] {
  const ext = (filename || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";
  const looksAss = ext === "ass" || ext === "ssa" || /\[Script Info\]|\[Events\]/i.test(text);
  const looksTtml =
    ext === "ttml" ||
    ext === "dfxp" ||
    ext === "xml" ||
    /<tt\b|<tt:tt\b|xmlns[^"']*ttml/i.test(text);
  if (looksAss) {
    const cues = parseAss(text);
    if (cues.length > 0) return cues;
  }
  if (looksTtml) {
    const cues = parseTtml(text);
    if (cues.length > 0) return cues;
  }
  // Default: SRT / WebVTT (parseWebVtt handles both).
  return parseWebVtt(text);
}

export function detectYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.slice(1).split("/")[0] || null;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return v;
      const parts = u.pathname.split("/").filter(Boolean);
      const idx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (idx >= 0 && parts[idx + 1]) return parts[idx + 1];
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function detectVimeoId(url: string): string | null {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("vimeo.com")) return null;
    const id = u.pathname.split("/").filter(Boolean).pop();
    return id && /^\d+$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

// Long videos can hold more cues than one AI request may carry. Join neighbours
// until they fit, so the end of the video is still covered.
export function fitCues(cues: Cue[], max: number): Cue[] {
  if (cues.length <= max) return cues.map((c) => ({ start: c.start, end: c.end, text: c.text }));
  const size = Math.ceil(cues.length / max);
  const out: Cue[] = [];
  for (let i = 0; i < cues.length; i += size) {
    const group = cues.slice(i, i + size);
    out.push({
      start: group[0].start,
      end: group[group.length - 1].end,
      text: group.map((c) => c.text).join(" "),
    });
  }
  return out;
}

// -------- Cue timing sanity ------------------------------------------------
export type CueTimingIssue = {
  overlaps: number; // count of cues that start before the previous ends
  missing: number; // cues with zero/negative duration or NaN
  outOfOrder: number; // cues whose start goes backwards
};

export function analyzeCueTiming(cues: Cue[]): CueTimingIssue {
  let overlaps = 0;
  let missing = 0;
  let outOfOrder = 0;
  for (let i = 0; i < cues.length; i++) {
    const c = cues[i];
    if (!Number.isFinite(c.start) || !Number.isFinite(c.end) || c.end - c.start <= 0.01) missing++;
    if (i > 0) {
      const p = cues[i - 1];
      if (c.start < p.start - 0.001) outOfOrder++;
      else if (c.start < p.end - 0.001) overlaps++;
    }
  }
  return { overlaps, missing, outOfOrder };
}

// Sort by start, clamp overlaps to the next cue's start, and give missing/zero
// durations a minimum readable window. Non-destructive: returns a new array.
export function fixCueTiming(cues: Cue[]): Cue[] {
  const MIN_DUR = 0.6;
  const sorted = [...cues]
    .filter((c) => Number.isFinite(c.start))
    .map((c) => ({ ...c, start: Math.max(0, c.start) }))
    .sort((a, b) => a.start - b.start);

  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    const next = sorted[i + 1];
    if (!Number.isFinite(c.end) || c.end <= c.start) c.end = c.start + MIN_DUR;
    if (next && c.end > next.start) c.end = Math.max(c.start + 0.05, next.start);
    if (c.end - c.start < 0.05) c.end = c.start + 0.05;
  }
  return sorted;
}
