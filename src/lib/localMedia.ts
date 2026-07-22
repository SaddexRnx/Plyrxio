// Simple session-scoped store for a locally-selected media file.
// Uses an object URL so the <video> element can play the raw file
// without any upload/round-trip.

const KEY = "omniplayer:localMedia";

export type LocalMedia = {
  url: string;
  name: string;
  type: string;
  originalUrl?: string;
  poster?: string;
  sources?: Record<string, string>;
};

export function setLocalMedia(file: File): LocalMedia {
  const url = URL.createObjectURL(file);
  const media: LocalMedia = { url, name: file.name, type: file.type };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(media));
  } catch {
    /* ignore */
  }
  return media;
}

export function getLocalMedia(): LocalMedia | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalMedia;
  } catch {
    return null;
  }
}

export function clearLocalMedia() {
  const cur = getLocalMedia();
  if (cur?.url?.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(cur.url);
    } catch {
      /* ignore */
    }
  }
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
