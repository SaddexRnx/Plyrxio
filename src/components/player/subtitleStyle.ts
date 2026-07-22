export type SubtitlePosition = "top" | "middle" | "bottom";
export type SubtitleTheme = "classic" | "mono" | "highContrast" | "neon";
export type SubtitleLang = "off" | "es" | "fr" | "de" | "ja" | "ar" | "zh" | "pt";

export type SubtitleStyle = {
  fontSize: number; // px
  theme: SubtitleTheme;
  bgOpacity: number; // 0-100
  position: SubtitlePosition;
  secondaryLang: SubtitleLang;
  bgBlur: boolean;
};

export const LANG_LABELS: Record<SubtitleLang, string> = {
  off: "Off",
  es: "Spanish",
  fr: "French",
  de: "German",
  ja: "Japanese",
  ar: "Arabic",
  zh: "Chinese",
  pt: "Portuguese",
};

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 16,
  theme: "classic",
  bgOpacity: 60,
  position: "bottom",
  secondaryLang: "es",
  bgBlur: true,
};

export const THEME_COLORS: Record<
  SubtitleTheme,
  { primary: string; secondary: string; label: string }
> = {
  classic: {
    primary: "oklch(1 0 0)",
    secondary: "oklch(0.85 0.14 210)",
    label: "Classic",
  },
  mono: {
    primary: "oklch(1 0 0)",
    secondary: "oklch(0.75 0 0)",
    label: "Mono",
  },
  highContrast: {
    primary: "oklch(1 0.18 95)",
    secondary: "oklch(1 1 1)",
    label: "High Contrast",
  },
  neon: {
    primary: "oklch(0.9 0.22 145)",
    secondary: "oklch(0.85 0.2 320)",
    label: "Neon",
  },
};
