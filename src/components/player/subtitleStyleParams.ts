import {
  DEFAULT_SUBTITLE_STYLE,
  type SubtitlePosition,
  type SubtitleStyle,
  type SubtitleTheme,
  THEME_COLORS,
} from "./subtitleStyle";

/**
 * API parameter contract for controlling subtitle styling from the backend.
 *
 * All fields are optional. Any missing/invalid field falls back to the
 * DEFAULT_SUBTITLE_STYLE. Values are validated and clamped so callers cannot
 * push the player into an invalid state.
 *
 * Query-string form (used by the iframe embed & player-preview route):
 *   ?ccSize=18&ccTheme=neon&ccBg=60&ccPos=bottom
 *
 * JSON form (used by the JS/React SDK):
 *   { fontSize: 18, theme: "neon", bgOpacity: 60, position: "bottom" }
 */
export type SubtitleStyleParams = {
  ccSize?: number | string;
  ccTheme?: string;
  ccBg?: number | string;
  ccPos?: string;
  // JSON aliases (SDK style)
  fontSize?: number | string;
  theme?: string;
  bgOpacity?: number | string;
  position?: string;
};

const VALID_THEMES = Object.keys(THEME_COLORS) as SubtitleTheme[];
const VALID_POSITIONS: SubtitlePosition[] = ["top", "middle", "bottom"];

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

const toNum = (v: unknown): number | null => {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

export function parseSubtitleStyleParams(
  params: SubtitleStyleParams | Record<string, unknown> | undefined | null,
): SubtitleStyle {
  const p = (params ?? {}) as SubtitleStyleParams;
  const style: SubtitleStyle = { ...DEFAULT_SUBTITLE_STYLE };

  const size = toNum(p.ccSize ?? p.fontSize);
  if (size !== null) style.fontSize = clamp(Math.round(size), 12, 28);

  const bg = toNum(p.ccBg ?? p.bgOpacity);
  if (bg !== null) style.bgOpacity = clamp(Math.round(bg), 0, 100);

  const theme = (p.ccTheme ?? p.theme) as SubtitleTheme | undefined;
  if (theme && VALID_THEMES.includes(theme)) style.theme = theme;

  const pos = (p.ccPos ?? p.position) as SubtitlePosition | undefined;
  if (pos && VALID_POSITIONS.includes(pos)) style.position = pos;

  return style;
}

export function serializeSubtitleStyleParams(
  style: SubtitleStyle,
): Required<Pick<SubtitleStyleParams, "ccSize" | "ccTheme" | "ccBg" | "ccPos">> {
  return {
    ccSize: style.fontSize,
    ccTheme: style.theme,
    ccBg: style.bgOpacity,
    ccPos: style.position,
  };
}
