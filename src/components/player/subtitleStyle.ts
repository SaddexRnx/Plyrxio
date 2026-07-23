export type SubtitlePosition = "top" | "middle" | "bottom";
export type SubtitleTheme = "classic" | "mono" | "highContrast" | "neon";
export type SubtitleLang = string; // "off" | ISO code

export type SubtitleStyle = {
  fontSize: number; // px
  theme: SubtitleTheme;
  bgOpacity: number; // 0-100
  position: SubtitlePosition;
  secondaryLang: SubtitleLang;
  bgBlur: boolean;
  delayMs: number; // -10000..+10000 subtitle time offset in ms; +ve = later
};


export const LANG_OPTIONS: { code: SubtitleLang; label: string }[] = [
  { code: "off", label: "Off" },
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "ru", label: "Russian" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "zh-TW", label: "Chinese (Traditional)" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "bn", label: "Bengali" },
  { code: "ur", label: "Urdu" },
  { code: "fa", label: "Persian" },
  { code: "tr", label: "Turkish" },
  { code: "nl", label: "Dutch" },
  { code: "pl", label: "Polish" },
  { code: "sv", label: "Swedish" },
  { code: "no", label: "Norwegian" },
  { code: "da", label: "Danish" },
  { code: "fi", label: "Finnish" },
  { code: "el", label: "Greek" },
  { code: "he", label: "Hebrew" },
  { code: "th", label: "Thai" },
  { code: "vi", label: "Vietnamese" },
  { code: "id", label: "Indonesian" },
  { code: "ms", label: "Malay" },
  { code: "uk", label: "Ukrainian" },
  { code: "cs", label: "Czech" },
  { code: "ro", label: "Romanian" },
  { code: "hu", label: "Hungarian" },
  { code: "sw", label: "Swahili" },
];

export const LANG_LABELS: Record<string, string> = Object.fromEntries(
  LANG_OPTIONS.map((o) => [o.code, o.label]),
);

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 16,
  theme: "classic",
  bgOpacity: 60,
  position: "bottom",
  secondaryLang: "es",
  bgBlur: true,
  delayMs: 0,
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
