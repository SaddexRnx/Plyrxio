import { describe, expect, it } from "vitest";
import { DEFAULT_SUBTITLE_STYLE } from "./subtitleStyle";
import {
  parseSubtitleStyleParams,
  serializeSubtitleStyleParams,
  validateSubtitleStyleParams,
} from "./subtitleStyleParams";

describe("validateSubtitleStyleParams — defaults", () => {
  it("returns defaults with no issues for empty/undefined input", () => {
    for (const input of [undefined, null, {}, { ccSize: "", ccBg: "" }]) {
      const { style, issues } = validateSubtitleStyleParams(input);
      expect(style).toEqual(DEFAULT_SUBTITLE_STYLE);
      expect(issues).toEqual([]);
    }
  });
});

describe("validateSubtitleStyleParams — ccSize", () => {
  it("accepts valid numbers and numeric strings", () => {
    expect(validateSubtitleStyleParams({ ccSize: 20 }).style.fontSize).toBe(20);
    expect(validateSubtitleStyleParams({ ccSize: "18" }).style.fontSize).toBe(18);
  });

  it("rounds fractional values silently", () => {
    const { style, issues } = validateSubtitleStyleParams({ ccSize: 17.4 });
    expect(style.fontSize).toBe(17);
    expect(issues).toEqual([]);
  });

  it("clamps out-of-range values and reports an issue", () => {
    const low = validateSubtitleStyleParams({ ccSize: 4 });
    expect(low.style.fontSize).toBe(12);
    expect(low.issues[0]).toMatchObject({ param: "ccSize", fallback: 12 });

    const high = validateSubtitleStyleParams({ ccSize: 999 });
    expect(high.style.fontSize).toBe(28);
    expect(high.issues[0]).toMatchObject({ param: "ccSize", fallback: 28 });
  });

  it("reports non-numeric values and falls back to default", () => {
    const { style, issues } = validateSubtitleStyleParams({ ccSize: "huge" });
    expect(style.fontSize).toBe(DEFAULT_SUBTITLE_STYLE.fontSize);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      param: "ccSize",
      received: "huge",
      fallback: DEFAULT_SUBTITLE_STYLE.fontSize,
    });
  });
});

describe("validateSubtitleStyleParams — ccBg", () => {
  it("accepts valid values", () => {
    expect(validateSubtitleStyleParams({ ccBg: 0 }).style.bgOpacity).toBe(0);
    expect(validateSubtitleStyleParams({ ccBg: "100" }).style.bgOpacity).toBe(100);
  });

  it("clamps out-of-range values with an issue", () => {
    const neg = validateSubtitleStyleParams({ ccBg: -20 });
    expect(neg.style.bgOpacity).toBe(0);
    expect(neg.issues[0]).toMatchObject({ param: "ccBg", fallback: 0 });

    const over = validateSubtitleStyleParams({ ccBg: 250 });
    expect(over.style.bgOpacity).toBe(100);
    expect(over.issues[0]).toMatchObject({ param: "ccBg", fallback: 100 });
  });

  it("reports non-numeric values and falls back", () => {
    const { style, issues } = validateSubtitleStyleParams({ ccBg: "opaque" });
    expect(style.bgOpacity).toBe(DEFAULT_SUBTITLE_STYLE.bgOpacity);
    expect(issues[0]).toMatchObject({ param: "ccBg", received: "opaque" });
  });
});

describe("validateSubtitleStyleParams — ccTheme", () => {
  it.each(["classic", "mono", "highContrast", "neon"] as const)("accepts %s", (theme) => {
    const { style, issues } = validateSubtitleStyleParams({ ccTheme: theme });
    expect(style.theme).toBe(theme);
    expect(issues).toEqual([]);
  });

  it("reports unknown theme and falls back to default", () => {
    const { style, issues } = validateSubtitleStyleParams({ ccTheme: "rainbow" });
    expect(style.theme).toBe(DEFAULT_SUBTITLE_STYLE.theme);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({
      param: "ccTheme",
      received: "rainbow",
      fallback: DEFAULT_SUBTITLE_STYLE.theme,
    });
  });
});

describe("validateSubtitleStyleParams — ccPos", () => {
  it.each(["top", "middle", "bottom"] as const)("accepts %s", (pos) => {
    const { style, issues } = validateSubtitleStyleParams({ ccPos: pos });
    expect(style.position).toBe(pos);
    expect(issues).toEqual([]);
  });

  it("reports unknown position and falls back", () => {
    const { style, issues } = validateSubtitleStyleParams({ ccPos: "left" });
    expect(style.position).toBe(DEFAULT_SUBTITLE_STYLE.position);
    expect(issues[0]).toMatchObject({
      param: "ccPos",
      received: "left",
      fallback: DEFAULT_SUBTITLE_STYLE.position,
    });
  });
});

describe("validateSubtitleStyleParams — alias mapping", () => {
  it("maps SDK aliases fontSize/theme/bgOpacity/position", () => {
    const { style, issues } = validateSubtitleStyleParams({
      fontSize: 22,
      theme: "neon",
      bgOpacity: 40,
      position: "top",
    });
    expect(style).toEqual({
      fontSize: 22,
      theme: "neon",
      bgOpacity: 40,
      position: "top",
      secondaryLang: "es",
      bgBlur: true,
      delayMs: 0,
    });
    expect(issues).toEqual([]);
  });

  it("prefers cc-prefixed params over SDK aliases", () => {
    const { style } = validateSubtitleStyleParams({
      ccSize: 24,
      fontSize: 12,
      ccTheme: "mono",
      theme: "neon",
      ccBg: 10,
      bgOpacity: 90,
      ccPos: "top",
      position: "bottom",
    });
    expect(style).toEqual({
      fontSize: 24,
      theme: "mono",
      bgOpacity: 10,
      position: "top",
      secondaryLang: "es",
      bgBlur: true,
      delayMs: 0,
    });
  });

  it("validates aliases the same way as cc* params", () => {
    const { style, issues } = validateSubtitleStyleParams({
      fontSize: "big",
      theme: "sparkle",
      bgOpacity: 500,
      position: "north",
    });
    // Invalid → default; out-of-range numerics → clamped
    expect(style.fontSize).toBe(DEFAULT_SUBTITLE_STYLE.fontSize);
    expect(style.theme).toBe(DEFAULT_SUBTITLE_STYLE.theme);
    expect(style.bgOpacity).toBe(100);
    expect(style.position).toBe(DEFAULT_SUBTITLE_STYLE.position);
    expect(issues.map((i) => i.param).sort()).toEqual(
      ["ccBg", "ccPos", "ccSize", "ccTheme"].sort(),
    );
  });
});

describe("aggregation and helpers", () => {
  it("collects multiple issues in a single pass", () => {
    const { issues } = validateSubtitleStyleParams({
      ccSize: "nope",
      ccTheme: "??",
      ccBg: 9999,
      ccPos: "sideways",
    });
    expect(issues).toHaveLength(4);
  });

  it("parseSubtitleStyleParams returns only the style", () => {
    const style = parseSubtitleStyleParams({ ccSize: 20, ccTheme: "neon" });
    expect(style.fontSize).toBe(20);
    expect(style.theme).toBe("neon");
  });

  it("serializeSubtitleStyleParams round-trips through validate", () => {
    const original = {
      fontSize: 22,
      theme: "mono",
      bgOpacity: 30,
      position: "top",
      secondaryLang: "es",
      bgBlur: true,
      delayMs: 0,
    } as const;
    const serialized = serializeSubtitleStyleParams(original);
    expect(serialized).toEqual({
      ccSize: 22,
      ccTheme: "mono",
      ccBg: 30,
      ccPos: "top",
    });
    const { style, issues } = validateSubtitleStyleParams(serialized);
    expect(style).toEqual(original);
    expect(issues).toEqual([]);
  });
});
