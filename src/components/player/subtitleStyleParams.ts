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

export type SubtitleStyleIssue = {
  param: "ccSize" | "ccTheme" | "ccBg" | "ccPos";
  received: unknown;
  reason: string;
  fallback: string | number;
};

export type SubtitleStyleParseResult = {
  style: SubtitleStyle;
  issues: SubtitleStyleIssue[];
};

export function validateSubtitleStyleParams(
  params: SubtitleStyleParams | Record<string, unknown> | undefined | null,
): SubtitleStyleParseResult {
  const p = (params ?? {}) as SubtitleStyleParams;
  const style: SubtitleStyle = { ...DEFAULT_SUBTITLE_STYLE };
  const issues: SubtitleStyleIssue[] = [];

  const rawSize = p.ccSize ?? p.fontSize;
  if (rawSize !== undefined && rawSize !== null && rawSize !== "") {
    const n = toNum(rawSize);
    if (n === null) {
      issues.push({
        param: "ccSize",
        received: rawSize,
        reason: "Not a valid number",
        fallback: style.fontSize,
      });
    } else {
      const rounded = Math.round(n);
      const clamped = clamp(rounded, 12, 28);
      if (clamped !== rounded) {
        issues.push({
          param: "ccSize",
          received: rawSize,
          reason: "Out of range (must be 12–28)",
          fallback: clamped,
        });
      }
      style.fontSize = clamped;
    }
  }

  const rawBg = p.ccBg ?? p.bgOpacity;
  if (rawBg !== undefined && rawBg !== null && rawBg !== "") {
    const n = toNum(rawBg);
    if (n === null) {
      issues.push({
        param: "ccBg",
        received: rawBg,
        reason: "Not a valid number",
        fallback: style.bgOpacity,
      });
    } else {
      const rounded = Math.round(n);
      const clamped = clamp(rounded, 0, 100);
      if (clamped !== rounded) {
        issues.push({
          param: "ccBg",
          received: rawBg,
          reason: "Out of range (must be 0–100)",
          fallback: clamped,
        });
      }
      style.bgOpacity = clamped;
    }
  }

  const rawTheme = p.ccTheme ?? p.theme;
  if (rawTheme !== undefined && rawTheme !== null && rawTheme !== "") {
    if (VALID_THEMES.includes(rawTheme as SubtitleTheme)) {
      style.theme = rawTheme as SubtitleTheme;
    } else {
      issues.push({
        param: "ccTheme",
        received: rawTheme,
        reason: `Unknown theme (allowed: ${VALID_THEMES.join(", ")})`,
        fallback: style.theme,
      });
    }
  }

  const rawPos = p.ccPos ?? p.position;
  if (rawPos !== undefined && rawPos !== null && rawPos !== "") {
    if (VALID_POSITIONS.includes(rawPos as SubtitlePosition)) {
      style.position = rawPos as SubtitlePosition;
    } else {
      issues.push({
        param: "ccPos",
        received: rawPos,
        reason: `Unknown position (allowed: ${VALID_POSITIONS.join(", ")})`,
        fallback: style.position,
      });
    }
  }

  return { style, issues };
}

export function parseSubtitleStyleParams(
  params: SubtitleStyleParams | Record<string, unknown> | undefined | null,
): SubtitleStyle {
  return validateSubtitleStyleParams(params).style;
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
