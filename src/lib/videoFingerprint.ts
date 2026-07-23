// Stable, deterministic fingerprints for videos so caches (transcripts,
// translations, embedded tracks, summaries) survive filename changes and
// blob-URL churn. Two paths:
//   * URLs → normalized URL string.
//   * Files → size + first/last-chunk SHA-256 (partial hash). Fast on files
//     of any size; virtually zero collision risk for real videos because the
//     mux headers + last GOP are unique.

const CHUNK_BYTES = 64 * 1024;

export type VideoFingerprint = {
  key: string;                 // Canonical cache key.
  source: "url" | "file";
  size?: number;               // Bytes (files only).
  duration?: number;           // Seconds (optional, when known).
  partialHash?: string;        // Hex SHA-256 of head+tail chunks.
  name?: string;               // Filename (files only; not part of key).
};

function toHex(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < b.length; i++) out += b[i].toString(16).padStart(2, "0");
  return out;
}

async function sha256(chunks: BlobPart[]): Promise<string> {
  const blob = new Blob(chunks);
  const buf = await blob.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return toHex(hash).slice(0, 24); // Truncate — 96 bits is plenty for caching.
}

/**
 * Fingerprint a local File / Blob. Reads only the first and last ~64 KB, so
 * cost is constant regardless of file size (works fine for 10 GB MKVs).
 * Include duration when available for extra collision resistance.
 */
export async function fingerprintFile(
  file: File | Blob,
  opts: { duration?: number } = {},
): Promise<VideoFingerprint> {
  const size = file.size;
  const name = (file as File).name;
  const head = file.slice(0, Math.min(CHUNK_BYTES, size));
  const tail = size > CHUNK_BYTES ? file.slice(size - CHUNK_BYTES) : new Blob();
  const partialHash = await sha256([head, tail]);
  const durPart = opts.duration && Number.isFinite(opts.duration)
    ? `:${Math.round(opts.duration)}`
    : "";
  const key = `file:${size}${durPart}:${partialHash}`;
  return { key, source: "file", size, duration: opts.duration, partialHash, name };
}

/**
 * Fingerprint a URL. Strips volatile query/hash and normalizes casing so the
 * same asset served with different signed params still shares a cache entry.
 */
export function fingerprintUrl(url: string): VideoFingerprint {
  let key = url;
  try {
    const u = new URL(url);
    // Drop signed-URL nonces / tokens / analytics.
    const drop = new Set([
      "token", "signature", "sig", "expires", "expiry", "st", "se",
      "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
      "t", "hash",
    ]);
    for (const k of Array.from(u.searchParams.keys())) {
      if (drop.has(k.toLowerCase())) u.searchParams.delete(k);
    }
    u.hash = "";
    key = `${u.protocol}//${u.host.toLowerCase()}${u.pathname}${u.search ? `?${u.searchParams.toString()}` : ""}`;
  } catch {
    // Non-URL (e.g. blob: or data:) — keep as-is.
  }
  return { key: `url:${key}`, source: "url" };
}

/** Best-effort: URL if it looks like one, otherwise fingerprint the File. */
export async function fingerprintSource(
  input: string | File | Blob,
  opts: { duration?: number } = {},
): Promise<VideoFingerprint> {
  if (typeof input === "string") return fingerprintUrl(input);
  return fingerprintFile(input, opts);
}
