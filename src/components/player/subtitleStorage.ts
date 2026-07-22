import { DEFAULT_SUBTITLE_STYLE, type SubtitleStyle } from "./subtitleStyle";

const KEY = "omniplayer:subtitle-style:";

export function loadSubtitleStyle(videoId: string): SubtitleStyle {
  if (typeof window === "undefined") return DEFAULT_SUBTITLE_STYLE;
  try {
    const raw = window.localStorage.getItem(KEY + videoId);
    if (!raw) return DEFAULT_SUBTITLE_STYLE;
    return { ...DEFAULT_SUBTITLE_STYLE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SUBTITLE_STYLE;
  }
}

export function saveSubtitleStyle(videoId: string, style: SubtitleStyle) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY + videoId, JSON.stringify(style));
  } catch {
    // ignore
  }
}
