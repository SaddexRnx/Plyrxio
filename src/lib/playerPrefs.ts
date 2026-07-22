import type { CueSource } from "./captions";

const KEY = "omniplayer:player-prefs:v2";

export type PlayerPrefs = {
  quality: string;
  subsOn: boolean;
  secondaryLang: string;
  cueSource: CueSource;
  subtitleMode: "single" | "double";
};

export const DEFAULT_PLAYER_PREFS: PlayerPrefs = {
  quality: "Auto",
  subsOn: true,
  secondaryLang: "off",
  cueSource: "builtin",
  subtitleMode: "single",
};

export function loadPlayerPrefs(): PlayerPrefs {
  if (typeof window === "undefined") return DEFAULT_PLAYER_PREFS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PLAYER_PREFS;
    return { ...DEFAULT_PLAYER_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PLAYER_PREFS;
  }
}

export function savePlayerPrefs(prefs: Partial<PlayerPrefs>) {
  if (typeof window === "undefined") return;
  try {
    const current = loadPlayerPrefs();
    window.localStorage.setItem(KEY, JSON.stringify({ ...current, ...prefs }));
  } catch {
    // ignore
  }
}
