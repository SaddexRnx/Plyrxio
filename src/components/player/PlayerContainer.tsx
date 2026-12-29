import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Play,
  Pause,
  Keyboard,
  Loader2,
  Sparkles,
  Captions as CaptionsIcon,
  Wand2,
  Youtube,
  X,
  Check,
  Download,
  Maximize2,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { PlayerControls, type Highlight } from "./PlayerControls";
import { SubtitleOverlay } from "./SubtitleOverlay";
import { SummaryPanel } from "./SummaryPanel";
import { ChatOverlay } from "./ChatOverlay";
import { CustomAiDialog } from "./CustomAiDialog";
import { isCustomAiActive } from "@/lib/customAi";
import { Logo } from "@/components/landing/Logo";
import { DEFAULT_SUBTITLE_STYLE, LANG_LABELS, type SubtitleStyle } from "./subtitleStyle";
import { loadSubtitleStyle } from "./subtitleStorage";
import { loadPlayerPrefs, savePlayerPrefs } from "@/lib/playerPrefs";
import { translateLines } from "@/lib/translate.functions";
import { getDeviceProfile } from "@/lib/deviceProfile";
import { summarizeVideo, inferSpeakers } from "@/lib/videoAi.functions";
import { runSummarize, runInferSpeakers, runTranslate } from "@/lib/aiClient";
import type { SummaryData } from "./SummaryPanel";
import { splitMediaIntoAudioChunks } from "@/lib/audioChunks";
import {
  type Cue,
  type CueSource,
  detectYouTubeId,
  distributeTextAsCues,
  findActiveCueIdx,
  parseSubtitleFile,
  parseYouTubeJson3,
  analyzeCueTiming,
  fixCueTiming,
  fitCues,
} from "@/lib/captions";
import { cuesToSrt, cuesToVtt, cuesToBilingualVtt, downloadTextFile } from "@/lib/subtitleExport";
import {
  extractEmbeddedSubtitles,
  readHtml5TextTracks,
  resetFFmpeg,
  ocrBitmapTrack,
  ExtractError,
  subscribeFFmpegDiagnostics,
  retryFFmpegLoad,
  type EmbeddedTrack,
  type BitmapTrack,
} from "@/lib/ffmpegExtract";
import type { FFmpegDiagnostics } from "@/lib/ffmpegConfig";
import { loadPersistedEmbedCache, persistEmbedCacheEntry } from "@/lib/embedTrackCache";
import { getMyEmbedTracks, saveMyEmbedTracks } from "@/lib/embedTracksServer.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  loadGlossary,
  saveGlossary,
  getEntries,
  setEntries,
  type GlossaryEntry,
  type Glossary,
} from "@/lib/glossary";
import {
  loadSummary,
  cueFingerprint,
  makeVideoKey,
  saveSummary,
  loadSpeakers,
  saveSpeakers,
  type SpeakerData,
} from "@/lib/videoAiCache";

const DEMO_VIDEO_ID = "vid_q3_earnings";
const DURATION = 254;

// Human-friendly ETA readout. Uses measured extrapolation once progress is
// meaningful (>=15%); before that, falls back to an expected total derived
// from the video duration so we don't show absurd numbers like "21m" while
// the uploader is still stuck at 6%.
function fmtEta(startedAt: number, progress: number, videoDurationSec = 0) {
  if (!startedAt) return "estimating…";
  const elapsedMs = Date.now() - startedAt;
  // Rule of thumb: STT takes ~0.5x realtime, plus a small fixed overhead.
  const expectedTotalMs = Math.max(20_000, videoDurationSec * 500 + 8_000);
  const measuredTotalMs = progress > 0 ? (elapsedMs / progress) * 100 : Infinity;
  const totalMs = progress >= 15 ? measuredTotalMs : Math.max(expectedTotalMs, elapsedMs + 5_000);
  const remainingMs = Math.max(0, totalMs - elapsedMs);
  const s = Math.round(remainingMs / 1000);
  if (s < 60) return `${s}s remaining`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, "0")}s remaining`;
}

function friendlyAiMessage(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  if (/payment required|402|credits?/i.test(msg)) {
    return "Speech-to-text uses built-in AI credits, which are exhausted. Ask the owner to top up, or upload a shorter clip.";
  }
  if (/too many requests|429|rate.?limit/i.test(msg)) {
    return "AI is rate limited right now. Please wait a moment, then try again.";
  }
  return msg || "AI request failed. Please try again.";
}

const DEMO_HIGHLIGHTS: Highlight[] = [
  { pct: 9, label: "Introduction & agenda", time: "00:24" },
  { pct: 28, label: "Q3 revenue breakdown", time: "01:11" },
  { pct: 52, label: "Budget & operating margin", time: "02:12" },
  { pct: 74, label: "Product roadmap ahead", time: "03:08" },
  { pct: 92, label: "Analyst Q&A", time: "03:53" },
];

// Built-in demo track with per-language pre-baked strings (used as fast-path).
type BuiltInLang = "en" | "es" | "fr" | "de" | "ja" | "ar" | "zh" | "pt";
const BUILTIN_LANGS: BuiltInLang[] = ["en", "es", "fr", "de", "ja", "ar", "zh", "pt"];
type DemoCue = { at: number } & Record<BuiltInLang, string>;

const demoTrack: DemoCue[] = [
  {
    at: 0,
    en: "Welcome to the Q3 investor update.",
    es: "Bienvenidos a la actualización del tercer trimestre.",
    fr: "Bienvenue à la mise à jour du T3.",
    de: "Willkommen zum Q3-Investoren-Update.",
    ja: "第3四半期の投資家アップデートへようこそ。",
    ar: "مرحبًا بكم في تحديث الربع الثالث للمستثمرين.",
    zh: "欢迎参加第三季度投资者更新会议。",
    pt: "Bem-vindos à atualização do 3º trimestre.",
  },
  {
    at: 5,
    en: "Revenue grew 24% year over year.",
    es: "Los ingresos crecieron un 24% interanual.",
    fr: "Les revenus ont augmenté de 24 % en glissement annuel.",
    de: "Der Umsatz stieg im Jahresvergleich um 24 %.",
    ja: "収益は前年比24%増加しました。",
    ar: "نمت الإيرادات بنسبة 24٪ على أساس سنوي.",
    zh: "收入同比增长24%。",
    pt: "A receita cresceu 24% em relação ao ano anterior.",
  },
  {
    at: 10,
    en: "Enterprise adoption exceeded our forecast.",
    es: "La adopción empresarial superó nuestro pronóstico.",
    fr: "L'adoption en entreprise a dépassé nos prévisions.",
    de: "Die Unternehmensakzeptanz übertraf unsere Prognose.",
    ja: "エンタープライズ導入は予測を上回りました。",
    ar: "تجاوز اعتماد المؤسسات توقعاتنا.",
    zh: "企业采用超出了我们的预期。",
    pt: "A adoção empresarial superou nossa previsão.",
  },
  {
    at: 15,
    en: "We continue to invest in edge inference.",
    es: "Seguimos invirtiendo en inferencia en el borde.",
    fr: "Nous continuons d'investir dans l'inférence en périphérie.",
    de: "Wir investieren weiter in Edge-Inferenz.",
    ja: "エッジ推論への投資を続けています。",
    ar: "نواصل الاستثمار في الاستدلال الطرفي.",
    zh: "我们继续投资边缘推理。",
    pt: "Continuamos investindo em inferência de borda.",
  },
];

const builtinCues: Cue[] = demoTrack.map((d, i) => ({
  start: d.at,
  end: demoTrack[i + 1]?.at ?? d.at + 5,
  text: d.en,
}));

const SHORTCUTS = [
  { k: "Space / K", d: "Play / Pause" },
  { k: "← / →", d: "Seek ±5s" },
  { k: "J / L", d: "Seek ±10s" },
  { k: "↑ / ↓", d: "Volume" },
  { k: "M", d: "Mute" },
  { k: "C", d: "Captions" },
  { k: "S", d: "Summary" },
  { k: "F", d: "Fullscreen" },
  { k: "?", d: "This help" },
];

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type SttState = {
  active: boolean;
  progress: number; // 0-100
  phase: "uploading" | "streaming" | "done" | "error";
  partial: string;
  segments: number;
  startedAt: number; // ms epoch — for elapsed/ETA readout
  error?: string;
};

const DEFAULT_STT: SttState = {
  active: false,
  progress: 0,
  phase: "uploading",
  partial: "",
  segments: 0,
  startedAt: 0,
};

export function PlayerContainer({
  initialSubtitleStyle,
  src,
  title,
  isDemo = false,
  sources,
  poster,
}: {
  initialSubtitleStyle?: SubtitleStyle;
  src?: string;
  title?: string;
  isDemo?: boolean;
  sources?: Record<string, string>;
  poster?: string;
} = {}) {
  const prefs = useMemo(() => loadPlayerPrefs(), []);
  const [playing, setPlaying] = useState(!src);
  const [hasStarted, setHasStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [duration, setDuration] = useState(src ? 0 : DURATION);
  const [volume, setVolume] = useState(75);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState(prefs.quality);
  const [subsOn, setSubsOn] = useState(prefs.subsOn);
  const [subtitleMode, setSubtitleMode] = useState<"single" | "double">(prefs.subtitleMode);
  const [playbackSrc, setPlaybackSrc] = useState(src);
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(() => {
    const base = initialSubtitleStyle ?? DEFAULT_SUBTITLE_STYLE;
    return { ...base, secondaryLang: prefs.secondaryLang || base.secondaryLang };
  });

  // Cue source state — persisted across sessions.
  const [cueSource, setCueSource] = useState<CueSource>(prefs.cueSource);
  const [extractedCues, setExtractedCues] = useState<Cue[]>([]);
  const [aiCues, setAiCues] = useState<Cue[]>([]);
  const [extractLang, setExtractLang] = useState<string>("");
  const [extractName, setExtractName] = useState<string>("");
  const [extractUrl, setExtractUrl] = useState<string>(src ?? "");
  const [extracting, setExtracting] = useState(false);
  const [stt, setStt] = useState<SttState>(DEFAULT_STT);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const sttAbortRef = useRef<AbortController | null>(null);
  const cancelTranslationRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (initialSubtitleStyle) {
      setSubtitleStyle({
        ...initialSubtitleStyle,
        secondaryLang: prefs.secondaryLang || initialSubtitleStyle.secondaryLang,
      });
    } else {
      const stored = loadSubtitleStyle(DEMO_VIDEO_ID);
      setSubtitleStyle({
        ...stored,
        secondaryLang: prefs.secondaryLang || stored.secondaryLang,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSubtitleStyle]);

  useEffect(() => {
    savePlayerPrefs({
      quality,
      subsOn,
      secondaryLang: subtitleStyle.secondaryLang,
      cueSource,
      subtitleMode,
    });
  }, [quality, subsOn, subtitleStyle.secondaryLang, cueSource, subtitleMode]);

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [ccStyleOpen, setCcStyleOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [customAiOn, setCustomAiOn] = useState(false);
  useEffect(() => {
    setCustomAiOn(isCustomAiActive());
  }, [aiSettingsOpen]);
  const [uiVisible, setUiVisible] = useState(true);
  const [burstKey, setBurstKey] = useState(0);
  const [burstIcon, setBurstIcon] = useState<"play" | "pause">("play");
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // AI translation cache per (source + lang).
  const [aiTranslations, setAiTranslations] = useState<Record<string, string[]>>({});
  const [translatingLang, setTranslatingLang] = useState<string | null>(null);
  const [translateProgress, setTranslateProgress] = useState(0);
  const [translateRetryAfter, setTranslateRetryAfter] = useState(0); // seconds
  const [translateRetryTick, setTranslateRetryTick] = useState(0);
  const translationStatus = useRef<Record<string, "pending" | "done">>({});
  const translateFn = useServerFn(translateLines);
  const summarizeFn = useServerFn(summarizeVideo);
  const inferSpeakersFn = useServerFn(inferSpeakers);

  // Glossary: pinned translations per target language, injected into the prompt.
  const [glossary, setGlossary] = useState<Glossary>(() => loadGlossary());
  const [glossaryDraft, setGlossaryDraft] = useState<{ source: string; target: string }>({
    source: "",
    target: "",
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  useEffect(() => {
    saveGlossary(glossary);
  }, [glossary]);

  // AI summary state (TL;DR + chapters + action items) derived from the transcript.
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryStartedAt, setSummaryStartedAt] = useState(0);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const summarizedKeyRef = useRef<string>("");
  const [summaryTick, setSummaryTick] = useState(0); // bumped by "Regenerate"
  const durationRef = useRef(duration);
  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  // Inferred speaker labels + per-cue assignments (from a second AI pass).
  const [speakers, setSpeakers] = useState<SpeakerData | null>(null);
  const [speakersLoading, setSpeakersLoading] = useState(false);
  const speakersKeyRef = useRef<string>("");

  const [autoTranscribeAttempted, setAutoTranscribeAttempted] = useState(false);

  const anyOverlayOpen =
    summaryOpen || chatOpen || helpOpen || qualityOpen || ccStyleOpen || sourcesOpen;
  const panelOverlayOpen = summaryOpen || chatOpen || helpOpen || sourcesOpen || aiSettingsOpen;
  const closeAllOverlays = useCallback(() => {
    setSummaryOpen(false);
    setChatOpen(false);
    setHelpOpen(false);
    setQualityOpen(false);
    setCcStyleOpen(false);
    setSourcesOpen(false);
  }, []);

  // Resolve active cues — fall back to builtin if the selected source is empty.
  const activeCues: Cue[] = useMemo(() => {
    if (cueSource === "extracted" && extractedCues.length > 0) return extractedCues;
    if (cueSource === "ai" && aiCues.length > 0) return aiCues;
    return isDemo ? builtinCues : [];
  }, [cueSource, extractedCues, aiCues, isDemo]);

  const effectiveSource: CueSource = useMemo(() => {
    if (cueSource === "extracted" && extractedCues.length > 0) return "extracted";
    if (cueSource === "ai" && aiCues.length > 0) return "ai";
    return isDemo ? "builtin" : cueSource;
  }, [cueSource, extractedCues.length, aiCues.length, isDemo]);

  // Identifies the exact set of captions on screen, so a translation made for
  // one subtitle file is never shown over another.
  const cuesKey = useMemo(() => cueFingerprint(activeCues), [activeCues]);

  // -------- AI translation (chunked, streaming into UI) --------
  useEffect(() => {
    const lang = subtitleStyle.secondaryLang;
    if (!lang || lang === "off") return;
    // New captions are still arriving. Translate once, when they are all here.
    if (stt.active) return;

    // Fast path: builtin source with pre-baked language.
    if (effectiveSource === "builtin" && (BUILTIN_LANGS as string[]).includes(lang)) return;

    const cacheKey = `${cuesKey}:${lang}`;
    if (translationStatus.current[cacheKey]) return;
    if (activeCues.length === 0) return;

    let cancelled = false;
    let failed = false;
    let userCancelled = false;
    let clearTimer: ReturnType<typeof setTimeout> | undefined;
    translationStatus.current[cacheKey] = "pending";
    setTranslatingLang(cacheKey);
    setTranslateProgress(2);
    cancelTranslationRef.current = () => {
      if (cancelled) return;
      cancelled = true;
      userCancelled = true;
      delete translationStatus.current[cacheKey];
      setAiTranslations((prev) => {
        const next = { ...prev };
        delete next[cacheKey];
        return next;
      });
      setTranslatingLang(null);
      setTranslateProgress(0);
    };

    const lines = activeCues.map((c) => c.text);
    const CHUNK = 20;
    const chunks: { start: number; lines: string[] }[] = [];
    for (let i = 0; i < lines.length; i += CHUNK) {
      chunks.push({ start: i, lines: lines.slice(i, i + CHUNK) });
    }

    // Seed with source text so nothing blanks out.
    setAiTranslations((prev) => ({ ...prev, [cacheKey]: [...lines] }));

    let done = 0;
    let cursor = 0;
    const CONCURRENCY = 3;
    const label = LANG_LABELS[lang] ?? lang;

    const runNext = async (): Promise<void> => {
      if (cancelled) return;
      const idx = cursor++;
      if (idx >= chunks.length) return;
      const c = chunks[idx];
      try {
        const r = await runTranslate(translateFn, {
          lines: c.lines,
          targetLang: lang,
          targetLabel: label,
          sourceLang: "auto",
          glossary: getEntries(glossary, lang),
        });
        if (cancelled) return;
        if ("error" in r && r.error) {
          const rateLimited = /429|rate.?limit|too many/i.test(r.error);
          if (rateLimited) {
            // Extract "Retry in Xs" hint if present, else default to 20s.
            const m = r.error.match(/(\d{1,3})\s*(?:s|sec|seconds?)/i);
            const wait = Math.min(120, Math.max(5, m ? Number(m[1]) : 20));
            failed = true;
            cancelled = true;
            delete translationStatus.current[cacheKey];
            setTranslateRetryAfter(wait);
            toast.warning("Rate limited — will auto-retry", {
              description: `Retrying in ${wait}s`,
            });
            return;
          }
          toast.error("AI translation paused", { description: r.error });
          failed = true;
          cancelled = true;
          delete translationStatus.current[cacheKey];
          setAiTranslations((prev) => {
            const next = { ...prev };
            delete next[cacheKey];
            return next;
          });
          return;
        }
        setAiTranslations((prev) => {
          const cur = prev[cacheKey] ? [...prev[cacheKey]] : [...lines];
          for (let j = 0; j < r.lines.length; j++) cur[c.start + j] = r.lines[j];
          return { ...prev, [cacheKey]: cur };
        });
      } catch (err) {
        if (cancelled) return;
        const msg = friendlyAiMessage(err);
        const status = (err as { status?: number }).status;
        if (status === 429 || /429|rate.?limit|too many/i.test(msg)) {
          const m = msg.match(/(\d{1,3})\s*(?:s|sec|seconds?)/i);
          const wait = Math.min(120, Math.max(5, m ? Number(m[1]) : 20));
          failed = true;
          cancelled = true;
          delete translationStatus.current[cacheKey];
          setTranslateRetryAfter(wait);
          toast.warning("Rate limited — will auto-retry", { description: `Retrying in ${wait}s` });
          return;
        }
        toast.error("AI translation failed", { description: msg });
        failed = true;
        cancelled = true;
        delete translationStatus.current[cacheKey];
        setAiTranslations((prev) => {
          const next = { ...prev };
          delete next[cacheKey];
          return next;
        });
        return;
      }
      done++;
      setTranslateProgress(Math.round((done / chunks.length) * 100));
      return runNext();
    };

    Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, runNext))
      .then(() => {
        if (cancelled || failed) return;
        translationStatus.current[cacheKey] = "done";
        setTranslateProgress(100);
        toast.success(`Translated to ${label}`);
      })
      .finally(() => {
        if (userCancelled) {
          setTranslatingLang(null);
          setTranslateProgress(0);
          return;
        }
        clearTimer = setTimeout(
          () => {
            setTranslatingLang(null);
            setTranslateProgress(0);
          },
          failed ? 0 : 500,
        );
      });

    return () => {
      cancelled = true;
      if (translationStatus.current[cacheKey] === "pending") {
        delete translationStatus.current[cacheKey];
      }
      if (clearTimer) clearTimeout(clearTimer);
      if (cancelTranslationRef.current) cancelTranslationRef.current = null;
    };
  }, [
    subtitleStyle.secondaryLang,
    effectiveSource,
    activeCues,
    cuesKey,
    stt.active,
    translateFn,
    glossary,
    translateRetryTick,
  ]);

  // Retry-After countdown: ticks the visible timer and re-triggers translation.
  useEffect(() => {
    if (translateRetryAfter <= 0) return;
    const id = setInterval(() => {
      setTranslateRetryAfter((s) => {
        if (s <= 1) {
          clearInterval(id);
          setTranslateRetryTick((t) => t + 1); // re-fire translation effect
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [translateRetryAfter]);

  const cancelTranslation = useCallback(() => {
    setTranslateRetryAfter(0);
    cancelTranslationRef.current?.();
  }, []);

  // -------- Auto-play tick for demo (no real src) --------
  useEffect(() => {
    if (src) return;
    if (!playing) return;
    const id = setInterval(() => {
      setTime((t) => (t + 0.5 >= duration ? 0 : t + 0.5));
    }, 500);
    return () => clearInterval(id);
  }, [playing, src, duration]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, volume / 100));
    v.muted = muted;
  }, [volume, muted]);

  // Reset per-source data when src changes.
  useEffect(() => {
    setExtractedCues([]);
    setAiCues([]);
    setExtractUrl(src ?? "");
    setExtractLang("");
    setExtractName("");
    setStt(DEFAULT_STT);
    setAiTranslations({});
    translationStatus.current = {};
    setPlaybackSrc(src);
    setBufferedEnd(0);
    setSummary(null);
    setSummaryError(null);
    summarizedKeyRef.current = "";
    setSpeakers(null);
    speakersKeyRef.current = "";
    setAutoTranscribeAttempted(false);
    sttAbortRef.current?.abort();
    sttAbortRef.current = null;
  }, [src]);

  const seekSeconds = useCallback((s: number) => {
    const t = Math.max(0, s);
    setTime(t);
    const v = videoRef.current;
    if (v) v.currentTime = t;
  }, []);

  const seekPct = useCallback(
    (p: number) => {
      const t = (p / 100) * duration;
      setTime(t);
      const v = videoRef.current;
      if (v) v.currentTime = t;
    },
    [duration],
  );
  const seekTime = useCallback((mmss: string) => {
    const [m, s] = mmss.split(":").map(Number);
    const t = m * 60 + s;
    setTime(t);
    const v = videoRef.current;
    if (v) v.currentTime = t;
  }, []);
  const seekBy = useCallback(
    (d: number) => {
      setTime((t) => {
        const next = Math.max(0, Math.min(duration, t + d));
        const v = videoRef.current;
        if (v) v.currentTime = next;
        return next;
      });
    },
    [duration],
  );

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    const wasPlaying = v ? !v.paused && !v.ended : playing;
    setBurstIcon(wasPlaying ? "pause" : "play");
    setBurstKey((k) => k + 1);
    if (!v) {
      setPlaying(!wasPlaying);
    } else if (wasPlaying) {
      v.pause();
    } else {
      // onPlay / onPause keep `playing` true to the element, so a blocked or
      // failed play() no longer leaves the button showing "pause".
      void v.play().catch(() => setPlaying(false));
    }
  }, [playing]);

  const fs = useCallback(() => {
    const el = ref.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        })
      | null;
    const v = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
        })
      | null;
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void>;
      webkitFullscreenElement?: Element | null;
    };
    const inFs = !!(document.fullscreenElement || doc.webkitFullscreenElement);
    if (!inFs) {
      if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else if (el?.webkitRequestFullscreen) void el.webkitRequestFullscreen();
      else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iOS Safari
    } else {
      if (document.exitFullscreen) void document.exitFullscreen().catch(() => {});
      else if (doc.webkitExitFullscreen) void doc.webkitExitFullscreen();
    }
  }, []);

  const pip = useCallback(async () => {
    const v = videoRef.current as
      | (HTMLVideoElement & {
          webkitSetPresentationMode?: (m: string) => void;
          webkitPresentationMode?: string;
        })
      | null;
    if (!v) return;
    try {
      const doc = document as Document & { pictureInPictureElement?: Element | null };
      if (doc.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (typeof v.requestPictureInPicture === "function") {
        await v.requestPictureInPicture();
      } else if (v.webkitSetPresentationMode) {
        v.webkitSetPresentationMode(
          v.webkitPresentationMode === "picture-in-picture" ? "inline" : "picture-in-picture",
        );
      } else {
        toast.error("Picture-in-Picture isn't supported in this browser");
      }
    } catch (err) {
      toast.error("Couldn't toggle Picture-in-Picture", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }, []);

  const wake = useCallback(() => {
    setUiVisible(true);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      if (playing && !anyOverlayOpen) setUiVisible(false);
    }, 2600);
  }, [playing, anyOverlayOpen]);

  const smartVideoClick = useCallback(() => {
    if (anyOverlayOpen) {
      closeAllOverlays();
      return;
    }
    togglePlay();
  }, [anyOverlayOpen, closeAllOverlays, togglePlay]);

  const rootPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!anyOverlayOpen) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest("[data-radix-popper-content-wrapper]") ||
        target.closest("[data-player-overlay]") ||
        target.closest("[data-player-controls]")
      ) {
        return;
      }
      closeAllOverlays();
    },
    [anyOverlayOpen, closeAllOverlays],
  );

  useEffect(() => {
    wake();
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [wake]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      )
        return;
      // Leave browser shortcuts (Ctrl+C, Ctrl+F, Ctrl+S…) and focused buttons alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === " " || e.key === "Enter") && el?.closest("button, a, [role=button]")) return;
      wake();
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          seekBy(-5);
          break;
        case "ArrowRight":
          e.preventDefault();
          seekBy(5);
          break;
        case "j":
        case "J":
          seekBy(-10);
          break;
        case "l":
        case "L":
          seekBy(10);
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume((v) => Math.min(100, v + 5));
          setMuted(false);
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume((v) => Math.max(0, v - 5));
          break;
        case "m":
        case "M":
          setMuted((m) => !m);
          break;
        case "c":
        case "C":
          setSubsOn((s) => !s);
          break;
        case "s":
        case "S":
          setSummaryOpen((s) => !s);
          break;
        case "f":
        case "F":
          fs();
          break;
        case "Escape":
          if (anyOverlayOpen) closeAllOverlays();
          break;
        case "?":
          setHelpOpen((h) => !h);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, fs, wake, anyOverlayOpen, closeAllOverlays]);

  // -------- Active cue (with user delay offset applied) --------
  const activeIdx = useMemo(() => {
    const shifted = time - (subtitleStyle.delayMs ?? 0) / 1000;
    return findActiveCueIdx(activeCues, shifted);
  }, [activeCues, time, subtitleStyle.delayMs]);

  // Stable per-video cache key (src + transcript fingerprint) — reused by
  // summary and chat persistence so reloading the same video is instant.
  const videoKey = useMemo(() => makeVideoKey(src, activeCues), [src, activeCues]);

  // -------- AI summary from transcript (localStorage-cached) --------
  useEffect(() => {
    if (activeCues.length === 0) {
      summarizedKeyRef.current = "";
      setSummary(null);
      setSummaryError(null);
      return;
    }
    // Captions still arriving would mean one paid request per chunk.
    if (stt.active) return;
    if (summarizedKeyRef.current === videoKey) return;

    // Cache hit: reuse instantly, skip the API call.
    const cached = loadSummary(videoKey);
    if (cached) {
      setSummary(cached);
      setSummaryError(null);
      setSummaryLoading(false);
      summarizedKeyRef.current = videoKey;
      return;
    }

    // A summary costs an AI request, so only make one when somebody opens the panel.
    if (!summaryOpen) {
      setSummary(null);
      setSummaryError(null);
      return;
    }
    summarizedKeyRef.current = videoKey;

    let cancelled = false;
    let settled = false;
    setSummaryLoading(true);
    setSummaryStartedAt(Date.now());
    setSummaryError(null);
    runSummarize(summarizeFn, {
      title,
      duration: durationRef.current || undefined,
      cues: fitCues(activeCues, 2000),
    })
      .then((res) => {
        if (cancelled) return;
        if ("error" in res && res.error) {
          setSummary(null);
          setSummaryError(res.error);
          return;
        }
        setSummary(res);
        saveSummary(videoKey, res);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setSummaryError(friendlyAiMessage(err));
        summarizedKeyRef.current = "";
      })
      .finally(() => {
        settled = true;
        if (!cancelled) setSummaryLoading(false);
      });
    return () => {
      cancelled = true;
      if (!settled) {
        // Interrupted: allow the next run to start again instead of loading forever.
        summarizedKeyRef.current = "";
        setSummaryLoading(false);
      }
    };
  }, [videoKey, activeCues, summarizeFn, title, summaryOpen, stt.active, summaryTick]);

  // -------- Inferred speaker labels (second AI pass, cached) --------
  useEffect(() => {
    if (activeCues.length < 2) {
      speakersKeyRef.current = "";
      setSpeakers(null);
      return;
    }
    // Avoid firing multiple AI jobs at once. Speaker inference is best-effort;
    // summary/chat are more important, and concurrent jobs can hit rate limits.
    if (stt.active || summaryLoading || summaryError) return;
    if (speakersKeyRef.current === videoKey) return;

    const cached = loadSpeakers(videoKey);
    if (cached) {
      setSpeakers(cached);
      setSpeakersLoading(false);
      speakersKeyRef.current = videoKey;
      return;
    }
    setSpeakers(null);
    if (!summaryOpen || !summary) return;
    speakersKeyRef.current = videoKey;

    let cancelled = false;
    let settled = false;
    const delay = window.setTimeout(() => {
      if (cancelled || summaryLoading || summaryError) return;
      setSpeakersLoading(true);
      // Cap the payload — inference is a hint, not a full re-analysis.
      const trimmed = activeCues.slice(0, 800).map((c) => ({
        start: c.start,
        end: c.end,
        text: c.text,
      }));
      runInferSpeakers(inferSpeakersFn, { title, cues: trimmed })
        .then((res) => {
          if (cancelled) return;
          // Pad assignments to the full cue count (unmapped tail → last speaker).
          const assignments = res.assignments.slice(0, activeCues.length);
          const fill = assignments[assignments.length - 1] ?? 0;
          while (assignments.length < activeCues.length) assignments.push(fill);
          const data: SpeakerData = { ...res, assignments };
          setSpeakers(data);
          saveSpeakers(videoKey, data);
        })
        .catch(() => {
          if (cancelled) return;
          speakersKeyRef.current = ""; // allow retry on next transcript
        })
        .finally(() => {
          settled = true;
          if (!cancelled) setSpeakersLoading(false);
        });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(delay);
      if (!settled) {
        speakersKeyRef.current = "";
        setSpeakersLoading(false);
      }
    };
  }, [
    videoKey,
    activeCues,
    inferSpeakersFn,
    title,
    summary,
    summaryOpen,
    stt.active,
    summaryLoading,
    summaryError,
  ]);

  // -------- Progress bar highlights from AI chapters (fall back to demo) --------
  const derivedHighlights: Highlight[] = useMemo(() => {
    if (summary?.chapters?.length && duration > 0) {
      return summary.chapters
        .filter((c) => c.seconds >= 0 && c.seconds <= duration)
        .map((c) => {
          const m = Math.floor(c.seconds / 60);
          const s = Math.floor(c.seconds % 60);
          return {
            pct: (c.seconds / duration) * 100,
            label: c.label,
            time: `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
          };
        });
    }
    return isDemo ? DEMO_HIGHLIGHTS : [];
  }, [summary, duration, isDemo]);

  const primaryText =
    effectiveSource === "builtin"
      ? (demoTrack[activeIdx]?.en ?? "")
      : (activeCues[activeIdx]?.text ?? "");

  const lang = subtitleStyle.secondaryLang;
  let secondaryText: string | undefined;
  if (lang && lang !== "off" && activeIdx >= 0) {
    if (effectiveSource === "builtin") {
      if (lang === "en") {
        secondaryText = demoTrack[activeIdx]?.en;
      } else if ((BUILTIN_LANGS as string[]).includes(lang)) {
        secondaryText = demoTrack[activeIdx]?.[lang as BuiltInLang];
      } else {
        const cacheKey = `${cuesKey}:${lang}`;
        secondaryText = aiTranslations[cacheKey]?.[activeIdx];
      }
    } else {
      secondaryText = aiTranslations[`${cuesKey}:${lang}`]?.[activeIdx];
      // Already in that language: one line is enough.
      if (secondaryText === primaryText) secondaryText = undefined;
    }
  }

  const progress = duration > 0 ? (time / duration) * 100 : 0;
  const buffered = src
    ? duration > 0
      ? Math.min(100, (bufferedEnd / duration) * 100)
      : 0
    : Math.min(100, progress + 8);
  const controlsHidden = !uiVisible && playing && !anyOverlayOpen;

  // -------- Extract captions from a YouTube URL --------
  const runExtract = useCallback(async () => {
    const raw = extractUrl.trim();
    if (!raw) {
      toast.error("Paste a YouTube URL first");
      return;
    }
    if (!detectYouTubeId(raw)) {
      toast.error("Only YouTube URLs are supported", {
        description: "Paste a youtube.com or youtu.be link.",
      });
      return;
    }
    setExtracting(true);
    try {
      const res = await fetch(`/api/public/embed-captions?url=${encodeURIComponent(raw)}&lang=en`);
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `Failed (${res.status})`);
      }
      const body = await res.text();
      const cues = parseYouTubeJson3(body);
      if (cues.length === 0) throw new Error("No cues parsed from track.");
      setExtractedCues(cues);
      setExtractLang(res.headers.get("x-caption-lang") ?? "");
      setExtractName(res.headers.get("x-caption-name") ?? "");
      setCueSource("extracted");
      toast.success(`Extracted ${cues.length} captions`, {
        description: `Language: ${res.headers.get("x-caption-lang") ?? "unknown"}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error("Extraction failed", {
        description: msg,
        action: src
          ? {
              label: "Use AI instead",
              onClick: () => void runTranscribe(),
            }
          : undefined,
      });
    } finally {
      setExtracting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extractUrl, src]);

  // -------- Upload .srt / .vtt subtitles (skip STT, translate straight away) --------
  const subFileRef = useRef<HTMLInputElement | null>(null);
  const onUploadSubs = useCallback(async (file: File | undefined) => {
    if (!file) return;
    const name = file.name || "subtitles";
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Subtitle file too large", { description: "Max 2 MB." });
      return;
    }
    try {
      const text = await file.text();
      const cues = parseSubtitleFile(text, name);
      if (cues.length === 0)
        throw new Error("Couldn't parse cues — must be a valid .srt or .vtt file.");
      setExtractedCues(cues);
      setExtractLang("uploaded");
      setExtractName(name);
      setCueSource("extracted");
      toast.success(`Loaded ${cues.length} cues from ${name}`, {
        description: "Pick a Secondary language to translate — no STT needed.",
      });
    } catch (err) {
      toast.error("Upload failed", {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  }, []);

  // -------- Detect + extract embedded subtitle tracks (ffmpeg.wasm / HTML5) --------
  const [embedTracks, setEmbedTracks] = useState<EmbeddedTrack[]>([]);
  const [bitmapTracks, setBitmapTracks] = useState<BitmapTrack[]>([]);
  const [embedBusy, setEmbedBusy] = useState(false);
  const [embedProgress, setEmbedProgress] = useState<{ phase: string; ratio?: number } | null>(
    null,
  );
  const [embedDetected, setEmbedDetected] = useState(false); // set once per src, success or fail
  const [selectedEmbedKeys, setSelectedEmbedKeys] = useState<Set<string>>(new Set());
  const embedAbortRef = useRef<AbortController | null>(null);

  // ffmpeg self-check / CDN diagnostics + last-op replay for the Retry button.
  const [ffDiag, setFfDiag] = useState<FFmpegDiagnostics | null>(null);
  const [ffRetrying, setFfRetrying] = useState(false);
  const lastFfmpegOpRef = useRef<null | (() => void)>(null);
  useEffect(() => subscribeFFmpegDiagnostics(setFfDiag), []);
  const retryFfmpeg = useCallback(async () => {
    if (ffRetrying) return;
    setFfRetrying(true);
    try {
      const diag = await retryFFmpegLoad();
      if (diag.status === "ready") {
        toast.success("ffmpeg re-initialised", {
          description: `Core: ${diag.coreCdn} · Wasm: ${diag.wasmCdn}`,
        });
        const op = lastFfmpegOpRef.current;
        if (op) op();
      } else {
        toast.error("ffmpeg still failing", {
          description: diag.lastError?.hint ?? diag.lastError?.message ?? "Unknown error",
        });
      }
    } finally {
      setFfRetrying(false);
    }
  }, [ffRetrying]);
  // Session + persisted cache of extracted results keyed by src. Rehydrated
  // from localStorage on mount so URL-based sources skip ffmpeg across
  // sessions; blob: URLs are intentionally not persisted.
  const embedCacheRef = useRef<Map<string, { tracks: EmbeddedTrack[]; bitmap: BitmapTrack[] }>>(
    new Map(),
  );

  // Server-side cache handles (per-user, syncs across devices). Falls back
  // silently to local cache when the user isn't signed in or the network fails.
  const fetchServerTracks = useServerFn(getMyEmbedTracks);
  const pushServerTracks = useServerFn(saveMyEmbedTracks);

  useEffect(() => {
    embedCacheRef.current = loadPersistedEmbedCache();
  }, []);

  const trackKey = useCallback((t: EmbeddedTrack) => `${t.index}-${t.lang}-${t.codec}`, []);

  // Persist a detection result to both local + (if signed-in) server cache.
  const persistExtractResult = useCallback(
    async (key: string, value: { tracks: EmbeddedTrack[]; bitmap: BitmapTrack[] }) => {
      embedCacheRef.current.set(key, value);
      persistEmbedCacheEntry(key, value);
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session) return;
        await pushServerTracks({
          data: { sourceKey: key, tracks: value.tracks, bitmap: value.bitmap },
        });
      } catch {
        /* server cache is best-effort */
      }
    },
    [pushServerTracks],
  );

  const applyEmbedTrack = useCallback((t: EmbeddedTrack) => {
    setExtractedCues(t.cues);
    setExtractLang(t.lang || "und");
    setExtractName(t.title || `Track #${t.index} (${t.codec})`);
    setCueSource("extracted");
    toast.success(`Loaded embedded track (${t.cues.length} cues)`, {
      description: `${t.lang || "und"} · ${t.codec}`,
    });
  }, []);

  const cancelDetectEmbedded = useCallback(() => {
    embedAbortRef.current?.abort();
    embedAbortRef.current = null;
    void resetFFmpeg();
    // Snap UI back to a clean pre-run state so the user can retry immediately.
    setEmbedBusy(false);
    setEmbedProgress(null);
  }, []);

  const runDetectEmbedded = useCallback(
    async (silentIfNone = false) => {
      if (embedBusy) return;
      lastFfmpegOpRef.current = () => {
        void runDetectEmbedded(silentIfNone);
      };
      const key = src ?? "";

      // Cached result — reuse without touching ffmpeg.
      const cached = key ? embedCacheRef.current.get(key) : undefined;
      if (cached) {
        setEmbedTracks(cached.tracks);
        setBitmapTracks(cached.bitmap);
        setEmbedDetected(true);
        if (cached.tracks.length > 0) applyEmbedTrack(cached.tracks[0]);
        else if (!silentIfNone) {
          toast.info("No text subtitle tracks found in this file");
        }
        return;
      }

      // Try the signed-in server cache before spinning up ffmpeg. Blob URLs
      // are per-session so we still skip the network for those.
      if (key && !key.startsWith("blob:") && !key.startsWith("data:")) {
        try {
          const { data: session } = await supabase.auth.getSession();
          if (session.session) {
            const res = await fetchServerTracks({ data: { sourceKey: key } });
            if (res.hit) {
              embedCacheRef.current.set(key, { tracks: res.tracks, bitmap: res.bitmap });
              persistEmbedCacheEntry(key, { tracks: res.tracks, bitmap: res.bitmap });
              setEmbedTracks(res.tracks);
              setBitmapTracks(res.bitmap);
              setEmbedDetected(true);
              if (res.tracks.length > 0) applyEmbedTrack(res.tracks[0]);
              else if (!silentIfNone) toast.info("No text subtitle tracks (from cloud cache)");
              return;
            }
          }
        } catch {
          /* fall through to local extraction */
        }
      }

      // Zero-cost path: HTML5 <track> already parsed by the browser.
      const v = videoRef.current;
      const html5 = v ? readHtml5TextTracks(v) : [];
      if (html5.length > 0) {
        setEmbedTracks(html5);
        setBitmapTracks([]);
        setEmbedDetected(true);
        if (key) void persistExtractResult(key, { tracks: html5, bitmap: [] });
        applyEmbedTrack(html5[0]);
        return;
      }

      if (!src) {
        if (!silentIfNone) toast.error("Load a file or URL first");
        return;
      }

      setEmbedBusy(true);
      setEmbedProgress({ phase: "Preparing" });
      const controller = new AbortController();
      embedAbortRef.current = controller;
      let finished = true;
      try {
        const { tracks, bitmap } = await extractEmbeddedSubtitles(src, {
          signal: controller.signal,
          onProgress: (p) => setEmbedProgress(p),
        });
        setEmbedTracks(tracks);
        setBitmapTracks(bitmap);
        if (key) void persistExtractResult(key, { tracks, bitmap });
        if (tracks.length > 0) applyEmbedTrack(tracks[0]);
      } catch (err) {
        if (err instanceof ExtractError) {
          if (err.code === "aborted") {
            finished = false;
            toast.info("Detection cancelled");
          } else if (err.code === "bitmap-only") {
            const bmp = err.bitmap ?? [];
            setBitmapTracks(bmp);
            setEmbedTracks([]);
            if (key) void persistExtractResult(key, { tracks: [], bitmap: bmp });
            toast.warning("Only bitmap subtitles found", {
              description: "Run OCR below to convert them, or use STT / upload a .srt/.vtt.",
            });
          } else if (err.code === "no-tracks") {
            if (key) void persistExtractResult(key, { tracks: [], bitmap: [] });
            if (!silentIfNone) toast.info("No embedded subtitle tracks in this file");
          } else {
            finished = false;
            toast.error("Extraction failed", { description: err.message });
          }
        } else {
          finished = false;
          const msg = err instanceof Error ? err.message : String(err);
          toast.error("Couldn't extract embedded subtitles", { description: msg });
        }
      } finally {
        setEmbedBusy(false);
        setEmbedProgress(null);
        // Only say "no subtitles in this file" when the file was really read.
        // After a failure or a cancel the panel stays ready for another try.
        if (finished) setEmbedDetected(true);
        embedAbortRef.current = null;
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [src, embedBusy, applyEmbedTrack, persistExtractResult, fetchServerTracks],
  );

  // Reset per-source UI state when the source changes.
  useEffect(() => {
    setEmbedTracks([]);
    setBitmapTracks([]);
    setEmbedDetected(false);
    setSelectedEmbedKeys(new Set());
  }, [src]);

  // Auto-detect immediately after a local upload (blob: URL). Skips network
  // fetches, keeps the detection silent when there's nothing to surface.
  useEffect(() => {
    if (!src || !src.startsWith("blob:")) return;
    if (embedCacheRef.current.has(src)) return;
    const id = setTimeout(() => {
      void runDetectEmbedded(true);
    }, 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // -------- Multi-track batch translation --------
  const [batchBusy, setBatchBusy] = useState<{ done: number; total: number; label: string } | null>(
    null,
  );
  const [bilingualMode, setBilingualMode] = useState(false);
  const runTranslateSelectedTracks = useCallback(async () => {
    const targetLang = subtitleStyle.secondaryLang;
    if (!targetLang || targetLang === "off") {
      toast.error("Pick a Secondary language first", {
        description: "Open Captions → Secondary language, then try again.",
      });
      return;
    }
    const targetLabel = LANG_LABELS[targetLang] ?? targetLang;
    const chosen = embedTracks.filter((t) => selectedEmbedKeys.has(trackKey(t)));
    if (chosen.length === 0) {
      toast.info("Select at least one track");
      return;
    }
    setBatchBusy({ done: 0, total: chosen.length, label: targetLabel });
    let ok = 0;
    for (let i = 0; i < chosen.length; i++) {
      const t = chosen[i];
      setBatchBusy({ done: i, total: chosen.length, label: targetLabel });
      try {
        const CHUNK = 20;
        const lines = t.cues.map((c) => c.text);
        const outLines: string[] = [...lines];
        for (let s = 0; s < lines.length; s += CHUNK) {
          const slice = lines.slice(s, s + CHUNK);
          const r = await runTranslate(translateFn, {
            lines: slice,
            targetLang,
            targetLabel,
            sourceLang: t.lang || "auto",
            glossary: getEntries(glossary, targetLang),
          });
          if ("error" in r && r.error) throw new Error(r.error);
          for (let j = 0; j < r.lines.length; j++) outLines[s + j] = r.lines[j];
        }
        const base = `${(title || "captions").replace(/[^\w.-]+/g, "_")}.${t.lang || "und"}-${targetLang}`;
        if (bilingualMode) {
          const vtt = cuesToBilingualVtt(t.cues, outLines, {
            sourceLang: t.lang || "src",
            targetLang,
          });
          downloadTextFile(`${base}.bilingual.vtt`, "text/vtt", vtt);
        } else {
          const translatedCuesLocal: Cue[] = t.cues.map((c, k) => ({ ...c, text: outLines[k] }));
          downloadTextFile(`${base}.vtt`, "text/vtt", cuesToVtt(translatedCuesLocal));
        }
        ok++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error(`Failed on "${t.title || `Track #${t.index}`}"`, { description: msg });
      }
    }
    setBatchBusy(null);
    if (ok > 0) {
      toast.success(
        `${bilingualMode ? "Merged" : "Translated"} ${ok}/${chosen.length} track(s) → ${targetLabel}`,
      );
    }
  }, [
    embedTracks,
    selectedEmbedKeys,
    subtitleStyle.secondaryLang,
    trackKey,
    translateFn,
    glossary,
    title,
    bilingualMode,
  ]);

  // -------- OCR bitmap subtitle tracks (PGS / VobSub / DVB) --------
  const [ocrBusy, setOcrBusy] = useState<{ index: number; phase: string; ratio?: number } | null>(
    null,
  );
  const ocrAbortRef = useRef<AbortController | null>(null);

  const cancelOcr = useCallback(() => {
    ocrAbortRef.current?.abort();
    ocrAbortRef.current = null;
    void resetFFmpeg();
    setOcrBusy(null);
  }, []);

  const runOcrBitmapTrack = useCallback(
    async (track: BitmapTrack) => {
      if (!src) {
        toast.error("Load a file or URL first");
        return;
      }
      if (ocrBusy) return;
      lastFfmpegOpRef.current = () => {
        void runOcrBitmapTrack(track);
      };
      if (!duration || duration <= 0) {
        toast.error("Waiting for media duration — try again in a moment.");
        return;
      }
      const controller = new AbortController();
      ocrAbortRef.current = controller;
      setOcrBusy({ index: track.index, phase: "Starting OCR" });
      toast.info("Running OCR", {
        description: `Language: ${track.lang || "auto"} · this can take a few minutes on long files.`,
      });
      try {
        const cues = await ocrBitmapTrack(src, track, {
          durationSec: duration,
          signal: controller.signal,
          langHint: track.lang,
          onProgress: (p) => setOcrBusy({ index: track.index, phase: p.phase, ratio: p.ratio }),
        });
        setExtractedCues(cues);
        setExtractLang(track.lang || "und");
        setExtractName(`OCR · Track #${track.index} (${track.codec})`);
        setCueSource("extracted");
        toast.success(`OCR complete — ${cues.length} cues`, {
          description: `From ${track.codec.toUpperCase()} track (${track.lang || "und"})`,
        });
      } catch (err) {
        if (err instanceof ExtractError && err.code === "aborted") {
          toast.info("OCR cancelled");
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          toast.error("OCR failed", { description: msg });
        }
      } finally {
        setOcrBusy(null);
        ocrAbortRef.current = null;
      }
    },
    [src, duration, ocrBusy],
  );

  // -------- Generate AI captions from current media (STT) --------
  const runTranscribe = useCallback(async () => {
    if (!src) {
      toast.error("Load a file or URL first");
      return;
    }
    if (stt.active) return;

    sttAbortRef.current?.abort();
    const controller = new AbortController();
    sttAbortRef.current = controller;

    setStt({ ...DEFAULT_STT, active: true, phase: "uploading", startedAt: Date.now() });

    let blob: Blob;
    const tryFetch = async (u: string) => {
      const r = await fetch(u, { signal: controller.signal });
      if (!r.ok) throw new Error(`Fetch ${r.status}`);
      return r.blob();
    };
    try {
      try {
        blob = await tryFetch(src);
      } catch {
        // CORS / network — retry via server proxy that bypasses CORS.
        const proxied = `/api/public/media-proxy?url=${encodeURIComponent(src)}`;
        blob = await tryFetch(proxied);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStt({
        ...DEFAULT_STT,
        phase: "error",
        error:
          "Couldn't read the media. If it's a private or auth-protected URL, download it and upload the file directly.",
      });
      toast.error("Can't access media for transcription", { description: msg });
      return;
    }

    setStt((s) => ({ ...s, phase: "streaming", progress: 6 }));
    try {
      const localDuration = videoRef.current?.duration || duration || 0;
      if (localDuration > 0 && localDuration <= 15 * 60 && blob.size <= 96 * 1024 * 1024) {
        try {
          const [{ browserWhisperProvider }, device] = await Promise.all([
            import("@/lib/stt/browserWhisper"),
            getDeviceProfile(),
          ]);
          if (await browserWhisperProvider.isAvailable(device)) {
            setStt((s) => ({ ...s, partial: "Downloading the private on-device caption model…" }));
            const local = await browserWhisperProvider.transcribe(blob, localDuration, {
              signal: controller.signal,
              onProgress: ({ note }) =>
                setStt((s) => ({ ...s, partial: note ?? "Running captions on this device" })),
            });
            const localCues: Cue[] = local.cues.map((cue) => ({
              start: cue.startTime,
              end: cue.endTime,
              text: cue.text,
            }));
            if (localCues.length > 0) {
              setAiCues(localCues);
              setCueSource("ai");
              setStt((s) => ({
                ...s,
                active: false,
                progress: 100,
                phase: "done",
                partial: "",
                segments: localCues.length,
              }));
              toast.success(`Generated ${localCues.length} on-device captions`);
              setTimeout(() => setStt((s) => ({ ...s, progress: 0 })), 800);
              return;
            }
          }
        } catch (localError) {
          if (controller.signal.aborted) throw localError;
          console.info("Local captions unavailable, trying cloud transcription", localError);
        }
      }

      const chunks =
        blob.size > 18 * 1024 * 1024
          ? await splitMediaIntoAudioChunks(blob)
          : [{ blob, start: 0, duration: videoRef.current?.duration || duration || 60 }];
      let completeCues: Cue[] = [];
      for (let index = 0; index < chunks.length; index++) {
        const chunk = chunks[index];
        const form = new FormData();
        const extension = chunks.length > 1 ? "wav" : extensionForMime(chunk.blob.type);
        form.append("file", chunk.blob, `audio-${index + 1}.${extension}`);
        const res = await fetch("/api/public/transcribe", {
          method: "POST",
          body: form,
          signal: controller.signal,
        });
        if (!res.ok || !res.body)
          throw new Error((await res.text().catch(() => "")) || `HTTP ${res.status}`);
        const text = await readTranscriptStream(res.body, (partial) => {
          setStt((s) => ({ ...s, partial: partial.slice(-140) }));
        });
        const newCues = distributeTextAsCues(text, chunk.duration).map((cue) => ({
          ...cue,
          start: cue.start + chunk.start,
          end: cue.end + chunk.start,
        }));
        completeCues = [...completeCues, ...newCues];
        setAiCues(completeCues);
        setCueSource("ai");
        setStt((s) => ({
          ...s,
          progress: Math.round(((index + 1) / chunks.length) * 100),
          segments: completeCues.length,
        }));
      }
      setStt((s) => ({
        ...s,
        active: false,
        progress: 100,
        phase: "done",
        partial: "",
        segments: completeCues.length,
      }));
      toast.success(`Generated ${completeCues.length} AI captions`);
      setTimeout(() => setStt((s) => ({ ...s, progress: 0 })), 800);
    } catch (err) {
      const msg = friendlyAiMessage(err);
      setStt((s) => ({
        ...s,
        active: false,
        progress: 0,
        phase: "error",
        partial: "",
        segments: 0,
        error: msg,
      }));
      if (!controller.signal.aborted) {
        toast.error("Transcription failed", { description: msg });
      }
    } finally {
      /* request cleanup is handled by AbortController */
    }
  }, [src, stt.active, duration]);

  // Transcription is user-initiated only — no auto-run on load.
  // Users trigger it explicitly via the "Generate with AI" button.

  const cancelTranscribe = useCallback(() => {
    sttAbortRef.current?.abort();
    setStt(DEFAULT_STT);
  }, []);

  const selectCueSource = useCallback(
    (next: CueSource) => {
      if (next !== "ai" && stt.active) cancelTranscribe();
      setCueSource(next);
    },
    [stt.active, cancelTranscribe],
  );

  const downloadSubtitles = useCallback(
    (format: "vtt" | "srt") => {
      if (activeCues.length === 0) {
        toast.error("No subtitles to download");
        return;
      }
      const lang = subtitleStyle.secondaryLang;
      let secondary: (string | undefined)[] | undefined;
      if (lang && lang !== "off") {
        if (effectiveSource === "builtin" && (BUILTIN_LANGS as string[]).includes(lang)) {
          secondary = demoTrack.map((d) => d[lang as BuiltInLang]);
        } else {
          const cacheKey = `${cuesKey}:${lang}`;
          secondary = aiTranslations[cacheKey];
        }
      }
      const base = (title || "subtitles").replace(/[^\w.-]+/g, "_").slice(0, 60);
      if (format === "vtt") {
        downloadTextFile(`${base}.vtt`, "text/vtt", cuesToVtt(activeCues, secondary));
      } else {
        downloadTextFile(`${base}.srt`, "application/x-subrip", cuesToSrt(activeCues, secondary));
      }
      toast.success(`Downloaded ${format.toUpperCase()}`);
    },
    [activeCues, cuesKey, effectiveSource, subtitleStyle.secondaryLang, aiTranslations, title],
  );

  // Current translated cues (target language only, no source track).
  const translatedCues: Cue[] | null = useMemo(() => {
    const lang = subtitleStyle.secondaryLang;
    if (!lang || lang === "off") return null;
    let lines: string[] | undefined;
    if (effectiveSource === "builtin" && (BUILTIN_LANGS as string[]).includes(lang)) {
      lines = demoTrack.map((d) => d[lang as BuiltInLang]);
    } else {
      lines = aiTranslations[`${cuesKey}:${lang}`];
    }
    if (!lines || lines.length === 0) return null;
    return activeCues.map((c, i) => ({ start: c.start, end: c.end, text: lines?.[i] || c.text }));
  }, [subtitleStyle.secondaryLang, effectiveSource, cuesKey, aiTranslations, activeCues]);

  const downloadTranslated = useCallback(
    (format: "vtt" | "srt") => {
      if (!translatedCues || translatedCues.length === 0) {
        toast.error("No translation ready yet");
        return;
      }
      const lang = subtitleStyle.secondaryLang;
      const base = `${(title || "subtitles").replace(/[^\w.-]+/g, "_").slice(0, 60)}.${lang}`;
      if (format === "vtt") {
        downloadTextFile(`${base}.vtt`, "text/vtt", cuesToVtt(translatedCues));
      } else {
        downloadTextFile(`${base}.srt`, "application/x-subrip", cuesToSrt(translatedCues));
      }
      toast.success(`Downloaded translated ${format.toUpperCase()}`);
    },
    [translatedCues, subtitleStyle.secondaryLang, title],
  );

  // Glossary helpers — bound to the currently-selected secondary language.
  const glossaryLang = subtitleStyle.secondaryLang;
  const currentGlossary = useMemo(
    () => (glossaryLang ? getEntries(glossary, glossaryLang) : []),
    [glossary, glossaryLang],
  );
  const addGlossaryEntry = useCallback(
    (entry: GlossaryEntry) => {
      if (!glossaryLang || !entry.source.trim() || !entry.target.trim()) return;
      setGlossary((g) => setEntries(g, glossaryLang, [...getEntries(g, glossaryLang), entry]));
      // Invalidate cached translation so it re-runs honoring the new pin.
      const key = `${cuesKey}:${glossaryLang}`;
      delete translationStatus.current[key];
      setAiTranslations((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setTranslateRetryTick((t) => t + 1);
    },
    [glossaryLang, cuesKey],
  );
  const removeGlossaryEntry = useCallback(
    (idx: number) => {
      if (!glossaryLang) return;
      setGlossary((g) => {
        const cur = getEntries(g, glossaryLang);
        return setEntries(
          g,
          glossaryLang,
          cur.filter((_, i) => i !== idx),
        );
      });
      const key = `${cuesKey}:${glossaryLang}`;
      delete translationStatus.current[key];
      setAiTranslations((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setTranslateRetryTick((t) => t + 1);
    },
    [glossaryLang, cuesKey],
  );

  return (
    <div
      ref={ref}
      onMouseMove={wake}
      onPointerDown={rootPointerDown}
      onMouseLeave={() => {
        if (playing && !anyOverlayOpen) setUiVisible(false);
      }}
      onDoubleClick={(e) => {
        // Double-clicking a word in a panel selects it. Only the video goes fullscreen.
        if (
          (e.target as HTMLElement).closest(
            "[data-player-overlay], [data-player-controls], button, input, textarea, select",
          )
        )
          return;
        fs();
      }}
      className="group/player relative w-full min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] sm:min-h-0"
      style={{ aspectRatio: "16/9", cursor: controlsHidden ? "none" : "default" }}
    >
      {src ? (
        <video
          ref={videoRef}
          src={playbackSrc}
          poster={poster}
          autoPlay={false}
          playsInline
          preload="metadata"
          onClick={smartVideoClick}
          onPlay={() => {
            setPlaying(true);
            setHasStarted(true);
          }}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onProgress={(e) => {
            const { buffered: b, currentTime } = e.currentTarget;
            for (let i = 0; i < b.length; i++) {
              if (b.start(i) <= currentTime + 0.5 && b.end(i) >= currentTime)
                setBufferedEnd(b.end(i));
            }
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
            e.currentTarget.volume = volume / 100;
            e.currentTarget.muted = muted;
          }}
          onDurationChange={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onCanPlay={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onEnded={() => setPlaying(false)}
          onError={() => {
            toast.error("Couldn't load this media", {
              description:
                "The URL may be blocked by CORS or the format isn't supported by your browser.",
            });
          }}
          className="absolute inset-0 h-full w-full bg-black object-contain"
        />
      ) : (
        <div className="absolute inset-0" onClick={smartVideoClick}>
          <motion.div
            animate={{
              background: [
                "radial-gradient(ellipse at 20% 30%, oklch(0.32 0 0) 0%, oklch(0.14 0 0) 60%)",
                "radial-gradient(ellipse at 70% 60%, oklch(0.36 0 0) 0%, oklch(0.14 0 0) 60%)",
                "radial-gradient(ellipse at 40% 80%, oklch(0.30 0 0) 0%, oklch(0.14 0 0) 60%)",
                "radial-gradient(ellipse at 20% 30%, oklch(0.32 0 0) 0%, oklch(0.14 0 0) 60%)",
              ],
            }}
            transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0"
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.08),transparent_60%)]" />
          <motion.div
            animate={{ opacity: [0.15, 0.35, 0.15] }}
            transition={{ duration: 6, repeat: Infinity }}
            className="absolute inset-0 bg-[linear-gradient(120deg,transparent_30%,rgba(255,255,255,0.05)_50%,transparent_70%)]"
          />
        </div>
      )}

      {/* Pre-play splash: blurred video + logo + title + big play */}
      <AnimatePresence>
        {src && !hasStarted && (
          <motion.div
            key="preplay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 z-[15] flex flex-col items-center justify-center bg-black/40 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.5 }}
              className="absolute left-5 top-5 sm:left-8 sm:top-8"
            >
              <Logo />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => {
                e.stopPropagation();
                setHasStarted(true);
                const v = videoRef.current;
                if (v) {
                  v.play()
                    .then(() => setPlaying(true))
                    .catch(() => setPlaying(false));
                }
              }}
              className="pointer-events-auto grid h-20 w-20 cursor-pointer place-items-center rounded-full border border-white/20 bg-white/10 text-white shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] backdrop-blur-md transition hover:scale-105 hover:bg-white/20 sm:h-24 sm:w-24"
            >
              <Play className="h-8 w-8 translate-x-[2px] fill-white sm:h-10 sm:w-10" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5 }}
              className="mt-6 max-w-[80%] text-center"
            >
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/60">
                Ready to play
              </div>
              <div className="mt-1 text-lg font-semibold text-white sm:text-xl">
                {title ?? "Untitled video"}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Watermark / title */}
      <motion.div
        animate={{ opacity: uiVisible && !panelOverlayOpen ? 1 : 0, y: uiVisible ? 0 : -6 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute left-5 right-[9.5rem] top-5 z-10 sm:right-56"
      >
        <div className="text-xs font-medium uppercase tracking-widest text-white/50">
          {src ? "Now playing" : "Live · Aurora Labs"}
        </div>
        <div className="truncate text-lg font-semibold text-white">
          {title ?? "Q3 Earnings Call"}
        </div>
      </motion.div>

      {/* Top-right buttons */}
      <motion.div
        animate={{ opacity: uiVisible && !chatOpen && !summaryOpen ? 1 : 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: chatOpen || summaryOpen ? "none" : "auto" }}
        className="absolute right-3 top-3 z-40 flex items-center gap-1.5 sm:right-5 sm:top-5 sm:gap-2"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            fs();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          title="Fullscreen"
          aria-label="Fullscreen"
          className="grid h-9 w-9 place-items-center rounded-md border border-white/10 bg-black/55 text-white backdrop-blur transition hover:bg-white/10 sm:hidden"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCcStyleOpen(false);
            setQualityOpen(false);
            setSourcesOpen((v) => !v);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          data-player-overlay
          title="Caption source"
          aria-label="Caption source"
          className={`inline-flex h-9 items-center gap-1.5 rounded-md border border-white/10 bg-black/55 px-2.5 text-xs backdrop-blur transition hover:bg-white/10 hover:text-white sm:h-8 ${
            sourcesOpen ? "bg-white/15 text-white" : "text-white/70"
          }`}
        >
          <CaptionsIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {effectiveSource === "builtin" && (isDemo ? "Original" : "Captions")}
            {effectiveSource === "extracted" && "Extracted"}
            {effectiveSource === "ai" && "AI"}
          </span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setHelpOpen((h) => !h);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="grid h-9 w-9 place-items-center rounded-md border border-white/10 bg-black/55 text-white/70 backdrop-blur transition hover:bg-white/10 hover:text-white sm:h-8 sm:w-8"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard className="h-4 w-4" />
        </button>
      </motion.div>

      {/* Caption source overlay */}
      <AnimatePresence>
        {sourcesOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            style={{ zIndex: 120 }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            data-player-overlay
            className="absolute right-5 top-16 z-[90] flex max-h-[calc(100%-5rem)] w-[min(360px,calc(100%-2.5rem))] flex-col overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-black/85 p-4 backdrop-blur-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Caption source</div>
              <button
                type="button"
                onClick={() => setSourcesOpen(false)}
                onPointerDown={(e) => e.stopPropagation()}
                className="grid h-6 w-6 place-items-center rounded text-white/50 hover:bg-white/5 hover:text-white"
                aria-label="Close"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-1.5">
              {isDemo && (
                <SourceRow
                  label="Original"
                  sub={
                    effectiveSource === "builtin"
                      ? `${builtinCues.length} demo cues`
                      : "Built-in track"
                  }
                  selected={cueSource === "builtin"}
                  onClick={() => selectCueSource("builtin")}
                />
              )}
              <SourceRow
                label="Uploaded / Extracted"
                sub={
                  extractedCues.length > 0
                    ? `${extractedCues.length} cues · ${extractLang || "und"}${extractName ? ` · ${extractName}` : ""}`
                    : "Upload .srt / .vtt or load from YouTube below"
                }
                selected={cueSource === "extracted"}
                disabled={extractedCues.length === 0}
                onClick={() => extractedCues.length > 0 && selectCueSource("extracted")}
              />
              <SourceRow
                label="AI-generated (STT)"
                sub={
                  aiCues.length > 0
                    ? `${aiCues.length} cues from speech-to-text`
                    : "Generate from the current audio"
                }
                selected={cueSource === "ai"}
                disabled={aiCues.length === 0}
                onClick={() => aiCues.length > 0 && selectCueSource("ai")}
              />
            </div>

            {/* Download current subtitles */}
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => downloadSubtitles("vtt")}
                disabled={activeCues.length === 0}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/10 disabled:opacity-40"
              >
                <Download className="h-3 w-3" /> Download .vtt
              </button>
              <button
                onClick={() => downloadSubtitles("srt")}
                disabled={activeCues.length === 0}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/10 disabled:opacity-40"
              >
                <Download className="h-3 w-3" /> Download .srt
              </button>
            </div>

            {/* Translated-only download (target language track) */}
            {translatedCues && translatedCues.length > 0 && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => downloadTranslated("vtt")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-100 transition hover:bg-emerald-400/20"
                >
                  <Download className="h-3 w-3" /> Translated .vtt ({subtitleStyle.secondaryLang})
                </button>
                <button
                  onClick={() => downloadTranslated("srt")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-100 transition hover:bg-emerald-400/20"
                >
                  <Download className="h-3 w-3" /> Translated .srt ({subtitleStyle.secondaryLang})
                </button>
              </div>
            )}

            {/* Upload subtitle file — skips STT entirely */}
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-white/90">
                <Download className="h-3.5 w-3.5 rotate-180" />
                Upload subtitles (.srt, .vtt, .ass, .ttml)
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] text-white/50">
                  Skip transcription — translate an existing file straight into your target
                  language.
                </div>
                <input
                  ref={subFileRef}
                  type="file"
                  accept=".srt,.vtt,.ass,.ssa,.ttml,.dfxp,.xml,text/vtt,application/x-subrip,application/ttml+xml,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    void onUploadSubs(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  onClick={() => subFileRef.current?.click()}
                  className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black transition hover:bg-white/90"
                >
                  Choose file
                </button>
              </div>

              {/* Caption preview + scrub controls (verify timings before translating) */}
              {extractedCues.length > 0 && (
                <div className="mt-3 border-t border-white/10 pt-2">
                  <button
                    onClick={() => setPreviewOpen((v) => !v)}
                    className="flex w-full items-center justify-between text-[11px] font-medium text-white/70 transition hover:text-white"
                  >
                    <span>Preview cues · {extractedCues.length}</span>
                    <span className="text-[10px] text-white/40">
                      {previewOpen ? "Hide" : "Show"} · click a row to seek
                    </span>
                  </button>
                  {(() => {
                    const issues = analyzeCueTiming(extractedCues);
                    const total = issues.overlaps + issues.missing + issues.outOfOrder;
                    if (total === 0) return null;
                    return (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-400/25 bg-amber-400/[0.06] px-2 py-1.5 text-[10px] text-amber-100">
                        <span>
                          Timing issues:{" "}
                          {issues.overlaps > 0 && (
                            <span className="mr-1">{issues.overlaps} overlap</span>
                          )}
                          {issues.missing > 0 && (
                            <span className="mr-1">{issues.missing} missing/zero</span>
                          )}
                          {issues.outOfOrder > 0 && <span>{issues.outOfOrder} out-of-order</span>}
                        </span>
                        <button
                          onClick={() => {
                            const fixed = fixCueTiming(extractedCues);
                            setExtractedCues(fixed);
                            toast.success("Timing auto-fixed", {
                              description: `${fixed.length} cues re-sorted and de-overlapped.`,
                            });
                          }}
                          className="rounded bg-amber-200/90 px-2 py-0.5 text-[10px] font-medium text-black transition hover:bg-amber-100"
                        >
                          Auto-fix timing
                        </button>
                      </div>
                    );
                  })()}
                  {previewOpen && (
                    <div className="mt-2">
                      {duration > 0 && (
                        <input
                          type="range"
                          min={0}
                          max={Math.max(1, Math.floor(duration))}
                          value={Math.min(Math.floor(time), Math.floor(duration))}
                          onChange={(e) => seekSeconds(Number(e.target.value))}
                          className="mb-2 w-full accent-white"
                          aria-label="Scrub preview timeline"
                        />
                      )}
                      <div className="max-h-40 overflow-y-auto overscroll-contain rounded-md border border-white/10 bg-black/40">
                        {extractedCues.slice(0, 400).map((cue, i) => {
                          const isActive = time >= cue.start && time < cue.end;
                          return (
                            <button
                              key={i}
                              onClick={() => seekSeconds(cue.start)}
                              className={`flex w-full items-start gap-2 px-2 py-1 text-left text-[10px] transition ${
                                isActive
                                  ? "bg-white/10 text-white"
                                  : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                              }`}
                            >
                              <span className="w-10 shrink-0 tabular-nums text-white/40">
                                {fmt(cue.start)}
                              </span>
                              <span className="line-clamp-2 flex-1">{cue.text}</span>
                            </button>
                          );
                        })}
                        {extractedCues.length > 400 && (
                          <div className="px-2 py-1 text-[10px] italic text-white/40">
                            + {extractedCues.length - 400} more (truncated)
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Detect + extract embedded subtitle tracks from the current media */}
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-white/90">
                  <Wand2 className="h-3.5 w-3.5" />
                  Embedded subtitles (MKV / MP4 / MOV)
                </div>
                {embedBusy ? (
                  <button
                    onClick={cancelDetectEmbedded}
                    className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/10"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    onClick={() => void runDetectEmbedded(false)}
                    disabled={!src}
                    className="rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-black transition hover:bg-white/90 disabled:opacity-40"
                  >
                    {embedTracks.length > 0 || bitmapTracks.length > 0
                      ? "Re-detect"
                      : "Detect tracks"}
                  </button>
                )}
              </div>
              <div className="text-[11px] text-white/50">
                Reads text subtitle streams already inside the file — no STT credits used. First run
                downloads the extractor (~30 MB, cached).
              </div>

              {/* ffmpeg diagnostics + retry — only shown on error or after a successful load. */}
              {ffDiag &&
                (ffDiag.status === "error" ||
                  ffDiag.status === "ready" ||
                  ffDiag.status === "loading") && (
                  <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[10px] text-white/60">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            "inline-block h-1.5 w-1.5 rounded-full " +
                            (ffDiag.status === "ready"
                              ? "bg-emerald-400"
                              : ffDiag.status === "error"
                                ? "bg-red-400"
                                : "bg-amber-400 animate-pulse")
                          }
                        />
                        <span className="font-medium text-white/80">
                          ffmpeg {ffDiag.status}
                          {ffDiag.status === "ready" && ffDiag.loadMs != null
                            ? ` · ${ffDiag.loadMs}ms`
                            : ""}
                        </span>
                      </div>
                      {(ffDiag.status === "error" || ffDiag.selfCheck === "failed") && (
                        <button
                          onClick={() => void retryFfmpeg()}
                          disabled={ffRetrying}
                          className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white transition hover:bg-white/15 disabled:opacity-50"
                        >
                          {ffRetrying ? "Retrying…" : "Retry ffmpeg load"}
                        </button>
                      )}
                    </div>
                    {(ffDiag.coreCdn || ffDiag.wasmCdn) && (
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-white/55">
                        <span>
                          core: <b className="text-white/75">{ffDiag.coreCdn ?? "—"}</b>
                        </span>
                        <span>
                          wasm: <b className="text-white/75">{ffDiag.wasmCdn ?? "—"}</b>
                        </span>
                        <span>
                          attempts: <b className="text-white/75">{ffDiag.attempts}</b>
                        </span>
                      </div>
                    )}
                    {ffDiag.lastError && (
                      <div className="mt-1 rounded-md border border-red-400/20 bg-red-500/5 p-1.5">
                        <div className="text-[10px] text-red-300/90">
                          <b>{ffDiag.lastError.phase}</b>: {ffDiag.lastError.message}
                        </div>
                        {ffDiag.lastError.hint && (
                          <div className="mt-0.5 text-[10px] text-white/70">
                            💡 {ffDiag.lastError.hint}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

              {embedBusy && (
                <div className="mt-2">
                  <div className="mb-1 flex items-center justify-between text-[10px] text-white/60">
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {embedProgress?.phase ?? "Working…"}
                    </span>
                    {typeof embedProgress?.ratio === "number" && (
                      <span>{Math.round(embedProgress.ratio * 100)}%</span>
                    )}
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                    {typeof embedProgress?.ratio === "number" ? (
                      <div
                        className="h-full bg-white/70 transition-all"
                        style={{ width: `${Math.round(embedProgress.ratio * 100)}%` }}
                      />
                    ) : (
                      <div className="h-full w-1/3 animate-[indeterminate_1.4s_ease-in-out_infinite] bg-white/70" />
                    )}
                  </div>
                </div>
              )}

              {embedTracks.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {embedTracks.map((t) => {
                    const key = trackKey(t);
                    const active =
                      cueSource === "extracted" &&
                      extractName === (t.title || `Track #${t.index} (${t.codec})`);
                    const checked = selectedEmbedKeys.has(key);
                    return (
                      <div
                        key={key}
                        className={`flex items-center gap-2 rounded-md border px-2 py-1.5 text-[11px] transition ${
                          active
                            ? "border-white/30 bg-white/10 text-white"
                            : "border-white/10 bg-white/[0.04] text-white/85 hover:bg-white/10"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            setSelectedEmbedKeys((prev) => {
                              const next = new Set(prev);
                              if (e.target.checked) next.add(key);
                              else next.delete(key);
                              return next;
                            });
                          }}
                          className="h-3 w-3 shrink-0 accent-white"
                          aria-label={`Select ${t.lang} track for batch translation`}
                        />
                        <button
                          onClick={() => applyEmbedTrack(t)}
                          className="flex flex-1 items-center justify-between gap-2 text-left"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 truncate">
                            {active && <Check className="h-3 w-3 shrink-0 text-emerald-300" />}
                            <span className="truncate">{t.title || `Track #${t.index}`}</span>
                            <span className="shrink-0 rounded bg-white/10 px-1 py-[1px] text-[9px] uppercase text-white/70">
                              {t.lang}
                            </span>
                            <span className="shrink-0 rounded bg-white/5 px-1 py-[1px] text-[9px] text-white/50">
                              {t.codec}
                            </span>
                          </span>
                          <span className="ml-2 shrink-0 text-white/50">{t.cues.length} cues</span>
                        </button>
                      </div>
                    );
                  })}

                  {/* Batch translation for selected tracks */}
                  {embedTracks.length > 1 && (
                    <div className="mt-1 flex flex-col gap-1.5 rounded-md bg-white/[0.03] px-2 py-1.5 text-[10px] text-white/70">
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {selectedEmbedKeys.size} selected ·{" "}
                          {subtitleStyle.secondaryLang && subtitleStyle.secondaryLang !== "off"
                            ? `→ ${LANG_LABELS[subtitleStyle.secondaryLang] ?? subtitleStyle.secondaryLang}`
                            : "pick Secondary language first"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              setSelectedEmbedKeys(
                                selectedEmbedKeys.size === embedTracks.length
                                  ? new Set()
                                  : new Set(embedTracks.map(trackKey)),
                              )
                            }
                            className="rounded border border-white/10 px-2 py-0.5 text-white/70 transition hover:bg-white/10"
                          >
                            {selectedEmbedKeys.size === embedTracks.length ? "Clear" : "All"}
                          </button>
                          <button
                            disabled={
                              !!batchBusy ||
                              selectedEmbedKeys.size === 0 ||
                              !subtitleStyle.secondaryLang ||
                              subtitleStyle.secondaryLang === "off"
                            }
                            onClick={() => void runTranslateSelectedTracks()}
                            className="rounded bg-white px-2 py-0.5 font-medium text-black transition hover:bg-white/90 disabled:opacity-40"
                          >
                            {batchBusy
                              ? `${bilingualMode ? "Merging" : "Translating"} ${batchBusy.done + 1}/${batchBusy.total}…`
                              : bilingualMode
                                ? "Translate + merge"
                                : "Translate selected"}
                          </button>
                        </div>
                      </div>
                      <label className="flex cursor-pointer select-none items-center gap-1.5 text-white/55">
                        <input
                          type="checkbox"
                          checked={bilingualMode}
                          onChange={(e) => setBilingualMode(e.target.checked)}
                          className="h-3 w-3 accent-white"
                        />
                        <span>
                          Merge as bilingual VTT (original + translation stacked in one file)
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Bitmap-only fallback — OCR pipeline, STT, or file upload */}
              {!embedBusy && embedTracks.length === 0 && bitmapTracks.length > 0 && (
                <div className="mt-2 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-2">
                  <div className="mb-1 text-[11px] font-medium text-amber-100">
                    Bitmap subtitle tracks found
                  </div>
                  <div className="mb-2 text-[10px] leading-snug text-amber-100/70">
                    PGS/VobSub streams are images. Run OCR per track to convert them to text — best
                    on Latin-script languages. Long files can take a few minutes.
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {bitmapTracks.map((b) => {
                      const busy = ocrBusy?.index === b.index;
                      return (
                        <div
                          key={`${b.index}-${b.codec}`}
                          className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-black/30 px-2 py-1.5"
                        >
                          <div className="min-w-0 truncate text-[11px] text-white/85">
                            <span className="mr-1 rounded bg-white/10 px-1 py-[1px] text-[9px] uppercase text-white/70">
                              {b.lang || "und"}
                            </span>
                            <span className="mr-1 rounded bg-white/5 px-1 py-[1px] text-[9px] text-white/50">
                              {b.codec}
                            </span>
                            <span className="text-white/60">{b.title || `Track #${b.index}`}</span>
                            {busy && ocrBusy && (
                              <span className="ml-2 text-[10px] text-white/50">
                                {ocrBusy.phase}
                                {typeof ocrBusy.ratio === "number"
                                  ? ` · ${Math.round(ocrBusy.ratio * 100)}%`
                                  : ""}
                              </span>
                            )}
                          </div>
                          {busy ? (
                            <button
                              onClick={cancelOcr}
                              className="shrink-0 rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] text-white/85 transition hover:bg-white/20"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              disabled={!!ocrBusy}
                              onClick={() => void runOcrBitmapTrack(b)}
                              className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-black transition hover:bg-white/90 disabled:opacity-40"
                            >
                              Run OCR
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      onClick={() => void runTranscribe()}
                      className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/10"
                    >
                      Or generate with AI (STT credits)
                    </button>
                    <button
                      onClick={() => subFileRef.current?.click()}
                      className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/10"
                    >
                      Or upload .srt / .vtt
                    </button>
                  </div>
                </div>
              )}

              {/* Detected-but-empty — no text or bitmap streams. Most common
                  cause is that the captions are burned into the video frames,
                  which browsers can't read. Offer STT / upload as the fix. */}
              {!embedBusy &&
                embedDetected &&
                embedTracks.length === 0 &&
                bitmapTracks.length === 0 && (
                  <div className="mt-2 rounded-lg border border-white/10 bg-white/[0.04] p-2">
                    <div className="mb-1 text-[11px] font-medium text-white/85">
                      No subtitle streams found
                    </div>
                    <div className="mb-2 text-[10px] leading-snug text-white/60">
                      Captions may be burned into the video frames (no separate stream to read).
                      Generate them with AI speech-to-text, or upload a matching .srt/.vtt file.
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() => void runTranscribe()}
                        className="rounded-md bg-white px-2.5 py-1 text-[11px] font-medium text-black transition hover:bg-white/90"
                      >
                        Generate with AI (STT)
                      </button>
                      <button
                        onClick={() => subFileRef.current?.click()}
                        className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/10"
                      >
                        Upload .srt / .vtt
                      </button>
                    </div>
                  </div>
                )}
            </div>

            {/* Glossary — pinned translations for the current target language */}
            {glossaryLang && glossaryLang !== "off" && glossaryLang !== "en" && (
              <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="mb-2 flex items-center justify-between gap-1.5 text-xs font-medium text-white/90">
                  <span>Glossary · {LANG_LABELS[glossaryLang] ?? glossaryLang}</span>
                  <span className="text-[10px] font-normal text-white/40">
                    {currentGlossary.length}/100 pinned
                  </span>
                </div>
                <p className="mb-2 text-[10px] leading-snug text-white/40">
                  Pin how key phrases (product names, characters, jargon) must be translated.
                  Changes re-run translation.
                </p>
                <div className="flex gap-1.5">
                  <input
                    value={glossaryDraft.source}
                    onChange={(e) => setGlossaryDraft((d) => ({ ...d, source: e.target.value }))}
                    placeholder="Source (e.g. Plyrxio)"
                    className="flex-1 rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
                  />
                  <input
                    value={glossaryDraft.target}
                    onChange={(e) => setGlossaryDraft((d) => ({ ...d, target: e.target.value }))}
                    placeholder="Preferred"
                    className="flex-1 rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        glossaryDraft.source.trim() &&
                        glossaryDraft.target.trim()
                      ) {
                        addGlossaryEntry(glossaryDraft);
                        setGlossaryDraft({ source: "", target: "" });
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      if (!glossaryDraft.source.trim() || !glossaryDraft.target.trim()) return;
                      addGlossaryEntry(glossaryDraft);
                      setGlossaryDraft({ source: "", target: "" });
                    }}
                    className="rounded-md bg-white px-2 py-1 text-[11px] font-medium text-black transition hover:bg-white/90"
                  >
                    Add
                  </button>
                </div>
                {currentGlossary.length > 0 && (
                  <div className="mt-2 max-h-32 space-y-1 overflow-y-auto overscroll-contain">
                    {currentGlossary.map((entry, i) => (
                      <div
                        key={`${entry.source}-${i}`}
                        className="flex items-center gap-1.5 rounded border border-white/5 bg-black/30 px-2 py-1 text-[10px]"
                      >
                        <span className="truncate text-white/70">{entry.source}</span>
                        <span className="text-white/30">→</span>
                        <span className="flex-1 truncate text-white">{entry.target}</span>
                        <button
                          onClick={() => removeGlossaryEntry(i)}
                          className="rounded p-0.5 text-white/40 hover:bg-white/10 hover:text-red-200"
                          aria-label="Remove glossary entry"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Extract action */}
            <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-white/90">
                <Youtube className="h-3.5 w-3.5" />
                Extract from YouTube
              </div>
              <div className="flex gap-1.5">
                <input
                  value={extractUrl}
                  onChange={(e) => setExtractUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="flex-1 rounded-md border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
                />
                <button
                  onClick={runExtract}
                  disabled={extracting}
                  className="inline-flex items-center gap-1 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black transition hover:bg-white/90 disabled:opacity-60"
                >
                  {extracting ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Fetching
                    </>
                  ) : (
                    "Extract"
                  )}
                </button>
              </div>
            </div>

            {/* AI generate action */}
            <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-white/90">
                <Wand2 className="h-3.5 w-3.5" />
                Generate with AI (speech-to-text)
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] text-white/50">
                  Runs on the current audio. Best on local files (≤ 20 MB).
                  {duration > 0 && (
                    <div className="mt-0.5 text-white/40">
                      ≈ {Math.max(1, Math.ceil(duration / 60))} min of audio · uses built-in AI
                      credits.
                    </div>
                  )}
                </div>
                {stt.active ? (
                  <button
                    onClick={cancelTranscribe}
                    className="rounded-md border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white/80 hover:bg-white/10"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    onClick={runTranscribe}
                    disabled={!src}
                    className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black transition hover:bg-white/90 disabled:opacity-50"
                  >
                    {aiCues.length > 0 ? "Regenerate" : "Generate"}
                  </button>
                )}
              </div>
              {stt.phase === "error" && stt.error && (
                <div className="mt-2 rounded-md border border-red-400/30 bg-red-400/10 px-2 py-1.5 text-[11px] leading-snug text-red-200/90">
                  {stt.error}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Play/pause burst */}
      <AnimatePresence>
        <motion.div
          key={burstKey}
          initial={{ scale: 0.4, opacity: 0.9 }}
          animate={{ scale: 1.4, opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
        >
          <div className="grid h-20 w-20 place-items-center rounded-full bg-white/15 backdrop-blur-md">
            {burstIcon === "play" ? (
              <Play className="ml-1 h-8 w-8 text-white" fill="currentColor" />
            ) : (
              <Pause className="h-8 w-8 text-white" fill="currentColor" />
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <SubtitleOverlay
        primary={subtitleMode === "single" && secondaryText ? secondaryText : primaryText}
        secondary={subtitleMode === "double" ? secondaryText : undefined}
        visible={subsOn && !!primaryText && (playing || time > 0.05)}
        style={subtitleStyle}
      />

      {/* AI progress banner — STT takes priority over translation */}
      <AnimatePresence>
        {(stt.active || translatingLang || translateRetryAfter > 0) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.25 }}
            data-player-overlay
            className="pointer-events-none absolute left-1/2 top-6 z-30 w-[min(420px,86%)] -translate-x-1/2 rounded-xl border border-white/10 bg-black/75 p-3 backdrop-blur-xl"
          >
            {stt.active ? (
              <>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                    className="grid h-5 w-5 place-items-center rounded-full bg-white/10"
                  >
                    <Wand2 className="h-3 w-3 text-white" />
                  </motion.span>
                  {stt.phase === "uploading"
                    ? "Uploading audio…"
                    : `Transcribing… ${stt.segments > 0 ? `~${stt.segments} segments` : ""}`}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      cancelTranscribe();
                    }}
                    className="pointer-events-auto ml-auto rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80 transition hover:bg-white/15"
                  >
                    Cancel
                  </button>
                </div>
                <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    animate={{ width: `${stt.progress}%` }}
                    transition={{ duration: 0.25 }}
                    className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.6)]"
                  />
                </div>
                <div className="mb-1.5 flex justify-between text-[10px] font-medium tabular-nums text-white/60">
                  <span>{stt.progress}%</span>
                  <span>{fmtEta(stt.startedAt, stt.progress, duration)}</span>
                </div>
                {duration > 0 && (
                  <div className="mb-1 text-[10px] text-white/40">
                    ≈ {Math.max(1, Math.ceil(duration / 60))} min of audio · built-in AI credits
                  </div>
                )}
                {stt.partial && (
                  <div className="line-clamp-2 text-[11px] italic text-white/60">
                    …{stt.partial}
                  </div>
                )}
              </>
            ) : translatingLang ? (
              <>
                <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                    className="grid h-5 w-5 place-items-center rounded-full bg-white/10"
                  >
                    <Sparkles className="h-3 w-3 text-white" />
                  </motion.span>
                  Translating to{" "}
                  {LANG_LABELS[translatingLang?.split(":")[1] ?? ""] ??
                    translatingLang?.split(":")[1]}
                  …
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      cancelTranslation();
                    }}
                    className="pointer-events-auto ml-auto rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80 transition hover:bg-white/15"
                  >
                    Cancel
                  </button>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    animate={{ width: `${translateProgress}%` }}
                    transition={{ duration: 0.25 }}
                    className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.6)]"
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] font-medium tabular-nums text-white/50">
                  <span>{translateProgress}%</span>
                  <span>
                    {activeCues.length} lines ·{" "}
                    {isCustomAiActive() ? "using your AI key" : "built-in AI credits"}
                  </span>
                </div>
              </>
            ) : translateRetryAfter > 0 ? (
              <div className="flex items-center gap-2 text-xs font-medium text-white">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-amber-400/20 text-amber-200">
                  <Sparkles className="h-3 w-3" />
                </span>
                <span>Rate limited — retrying in {translateRetryAfter}s</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setTranslateRetryAfter(0);
                  }}
                  className="pointer-events-auto ml-auto rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80 transition hover:bg-white/15"
                >
                  Cancel
                </button>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shortcuts help */}
      <AnimatePresence>
        {helpOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            data-player-overlay
            className="absolute left-1/2 top-1/2 z-40 max-h-[90%] w-[min(340px,90%)] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-black/80 p-5 backdrop-blur-2xl"
          >
            <div className="mb-3 text-sm font-semibold text-white">Keyboard shortcuts</div>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {SHORTCUTS.map((s) => (
                <li key={s.k} className="flex items-center justify-between gap-2">
                  <span className="text-white/60">{s.d}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white">
                    {s.k}
                  </kbd>
                </li>
              ))}
            </ul>
            <button
              onClick={() => setHelpOpen(false)}
              className="mt-4 w-full rounded-md bg-white/10 py-1.5 text-xs text-white hover:bg-white/15"
            >
              Close
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        animate={{ opacity: uiVisible ? 1 : 0, y: uiVisible ? 0 : 12 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        style={{
          zIndex: panelOverlayOpen ? 1 : 50,
          pointerEvents: uiVisible && !panelOverlayOpen ? "auto" : "none",
        }}
        className="absolute inset-x-0 bottom-0"
        data-player-controls
      >
        <PlayerControls
          playing={playing}
          onTogglePlay={togglePlay}
          progress={progress}
          buffered={buffered}
          onSeekPct={seekPct}
          volume={volume}
          onVolume={(v) => {
            setVolume(v);
            if (v > 0) setMuted(false);
          }}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          currentTime={fmt(time)}
          duration={fmt(duration)}
          durationSec={duration}
          highlights={derivedHighlights}
          quality={sources?.[quality] ? quality : "Auto"}
          qualities={sources ? Object.keys(sources) : []}
          onQuality={(nextQuality) => {
            const current = videoRef.current?.currentTime ?? time;
            setQuality(nextQuality);
            const next =
              nextQuality === "Auto" || nextQuality === "Original"
                ? src
                : (sources?.[nextQuality] ?? src);
            setPlaybackSrc(next);
            requestAnimationFrame(() => {
              if (!videoRef.current) return;
              videoRef.current.currentTime = current;
              if (playing) void videoRef.current.play().catch(() => {});
            });
            setQualityOpen(false);
          }}
          onToggleSubs={() => setSubsOn((s) => !s)}
          subsOn={subsOn}
          subtitleStyle={subtitleStyle}
          onSubtitleStyleChange={setSubtitleStyle}
          onToggleSummary={() => {
            setSourcesOpen(false);
            setCcStyleOpen(false);
            setQualityOpen(false);
            setChatOpen(false);
            setSummaryOpen((s) => !s);
          }}
          summaryOpen={summaryOpen}
          onToggleChat={() => {
            setSourcesOpen(false);
            setCcStyleOpen(false);
            setQualityOpen(false);
            setSummaryOpen(false);
            setChatOpen((c) => !c);
          }}
          chatOpen={chatOpen}
          onFullscreen={fs}
          onPip={pip}
          qualityOpen={qualityOpen}
          onQualityOpenChange={(open) => {
            if (open) {
              setSourcesOpen(false);
              setCcStyleOpen(false);
            }
            setQualityOpen(open);
          }}
          ccStyleOpen={ccStyleOpen}
          onCcStyleOpenChange={(open) => {
            if (open) {
              setSourcesOpen(false);
              setQualityOpen(false);
            }
            setCcStyleOpen(open);
          }}
          subtitleMode={subtitleMode}
          onSubtitleModeChange={setSubtitleMode}
          onOpenAiSettings={() => {
            setSourcesOpen(false);
            setCcStyleOpen(false);
            setQualityOpen(false);
            setAiSettingsOpen(true);
          }}
          customAiOn={customAiOn}
        />
      </motion.div>

      <CustomAiDialog open={aiSettingsOpen} onOpenChange={setAiSettingsOpen} />

      <SummaryPanel
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        onSeekSeconds={seekSeconds}
        summary={summary}
        loading={summaryLoading}
        loadingStartedAt={summaryStartedAt}
        error={summaryError}
        speakers={speakers}
        speakersLoading={speakersLoading}
        onRegenerate={() => {
          summarizedKeyRef.current = "";
          speakersKeyRef.current = "";
          setSummary(null);
          setSpeakers(null);
          if (videoKey) saveSummary(videoKey, { tldr: "", chapters: [], actionItems: [] });
          try {
            const raw = localStorage.getItem("plyrxio:videoai:v1");
            if (raw) {
              const all = JSON.parse(raw) as Record<string, unknown>;
              delete all[`sum::${videoKey}`];
              delete all[`spk::${videoKey}`];
              localStorage.setItem("plyrxio:videoai:v1", JSON.stringify(all));
            }
          } catch {
            /* noop */
          }
          setSummaryTick((t) => t + 1);
        }}
        transcript={activeCues}
        hasTranscript={activeCues.length > 0}
      />

      <ChatOverlay
        open={chatOpen}
        onOpenChange={setChatOpen}
        onSeekSeconds={seekSeconds}
        transcript={activeCues}
        title={title}
        videoKey={videoKey}
      />
    </div>
  );
}

async function readTranscriptStream(
  body: ReadableStream<Uint8Array>,
  onPartial: (text: string) => void,
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";
  let finalText = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const payload = line.trim().startsWith("data:") ? line.trim().slice(5).trim() : "";
      if (!payload || payload === "[DONE]") continue;
      try {
        const event = JSON.parse(payload) as { type?: string; delta?: string; text?: string };
        if (event.type === "transcript.text.delta" && event.delta) {
          accumulated += event.delta;
          onPartial(accumulated);
        } else if (event.type === "transcript.text.done") finalText = event.text ?? accumulated;
      } catch {
        /* ignore malformed events */
      }
    }
  }
  const text = (finalText || accumulated).trim();
  if (!text) throw new Error("The speech model returned an empty transcript.");
  return text;
}

function extensionForMime(type: string) {
  if (type.includes("webm")) return "webm";
  if (type.includes("mpeg")) return "mp3";
  if (type.includes("wav")) return "wav";
  if (type.includes("ogg")) return "ogg";
  if (type.includes("flac")) return "flac";
  if (type.includes("quicktime")) return "mov";
  if (type.includes("mp4") || type.includes("m4a")) return "mp4";
  return "bin";
}

function SourceRow({
  label,
  sub,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  sub: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
        selected
          ? "border-white/40 bg-white/10 text-white"
          : disabled
            ? "border-white/5 bg-white/[0.02] text-white/30"
            : "border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/[0.06] hover:text-white"
      }`}
    >
      <div className="min-w-0">
        <div className="truncate font-medium">{label}</div>
        <div className={`truncate text-[10px] ${selected ? "text-white/70" : "text-white/40"}`}>
          {sub}
        </div>
      </div>
      {selected && <Check className="ml-2 h-3.5 w-3.5 shrink-0 text-white" />}
    </button>
  );
}
