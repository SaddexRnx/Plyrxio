// Persistent cache for extracted embedded subtitle tracks so we don't re-run
// ffmpeg.wasm across sessions. Keyed by source URL — blob: URLs are per-
// session and intentionally skipped.

import type { EmbeddedTrack, BitmapTrack } from "./ffmpegExtract";

const KEY = "plyrxio.embedCache.v1";
const MAX_ENTRIES = 40;

export type EmbedCacheEntry = {
  tracks: EmbeddedTrack[];
  bitmap: BitmapTrack[];
  savedAt: number;
};

type CacheShape = Record<string, EmbedCacheEntry>;

function isPersistable(key: string): boolean {
  return !!key && !key.startsWith("blob:") && !key.startsWith("data:");
}

function read(): CacheShape {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CacheShape) : {};
  } catch {
    return {};
  }
}

function write(cache: CacheShape) {
  if (typeof window === "undefined") return;
  try {
    const entries = Object.entries(cache).sort((a, b) => b[1].savedAt - a[1].savedAt);
    const trimmed = Object.fromEntries(entries.slice(0, MAX_ENTRIES));
    window.localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    /* quota — drop silently */
  }
}

export function loadPersistedEmbedCache(): Map<
  string,
  { tracks: EmbeddedTrack[]; bitmap: BitmapTrack[] }
> {
  const raw = read();
  const map = new Map<string, { tracks: EmbeddedTrack[]; bitmap: BitmapTrack[] }>();
  for (const [k, v] of Object.entries(raw)) {
    map.set(k, { tracks: v.tracks ?? [], bitmap: v.bitmap ?? [] });
  }
  return map;
}

export function persistEmbedCacheEntry(
  key: string,
  value: { tracks: EmbeddedTrack[]; bitmap: BitmapTrack[] },
) {
  if (!isPersistable(key)) return;
  const cache = read();
  cache[key] = { ...value, savedAt: Date.now() };
  write(cache);
}
