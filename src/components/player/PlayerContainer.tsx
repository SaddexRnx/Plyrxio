import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play, Pause, Keyboard, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { PlayerControls, type Highlight } from "./PlayerControls";
import { SubtitleOverlay } from "./SubtitleOverlay";
import { SummaryPanel } from "./SummaryPanel";
import { ChatOverlay } from "./ChatOverlay";
import {
  DEFAULT_SUBTITLE_STYLE,
  LANG_LABELS,
  type SubtitleStyle,
} from "./subtitleStyle";
import { loadSubtitleStyle } from "./subtitleStorage";
import { loadPlayerPrefs, savePlayerPrefs } from "@/lib/playerPrefs";
import { translateLines } from "@/lib/translate.functions";

const DEMO_VIDEO_ID = "vid_q3_earnings";
const DURATION = 254; // seconds -> 04:14

const highlights: Highlight[] = [
  { pct: 9, label: "Introduction & agenda", time: "00:24" },
  { pct: 28, label: "Q3 revenue breakdown", time: "01:11" },
  { pct: 52, label: "Budget & operating margin", time: "02:12" },
  { pct: 74, label: "Product roadmap ahead", time: "03:08" },
  { pct: 92, label: "Analyst Q&A", time: "03:53" },
];

type BuiltInLang = "en" | "es" | "fr" | "de" | "ja" | "ar" | "zh" | "pt";
const BUILTIN_LANGS: BuiltInLang[] = ["en", "es", "fr", "de", "ja", "ar", "zh", "pt"];
type SubtitleCue = { at: number } & Record<BuiltInLang, string>;

const subtitleTrack: SubtitleCue[] = [
  { at: 0, en: "Welcome to the Q3 investor update.", es: "Bienvenidos a la actualización del tercer trimestre.", fr: "Bienvenue à la mise à jour du T3.", de: "Willkommen zum Q3-Investoren-Update.", ja: "第3四半期の投資家アップデートへようこそ。", ar: "مرحبًا بكم في تحديث الربع الثالث للمستثمرين.", zh: "欢迎参加第三季度投资者更新会议。", pt: "Bem-vindos à atualização do 3º trimestre." },
  { at: 5, en: "Revenue grew 24% year over year.", es: "Los ingresos crecieron un 24% interanual.", fr: "Les revenus ont augmenté de 24 % en glissement annuel.", de: "Der Umsatz stieg im Jahresvergleich um 24 %.", ja: "収益は前年比24%増加しました。", ar: "نمت الإيرادات بنسبة 24٪ على أساس سنوي.", zh: "收入同比增长24%。", pt: "A receita cresceu 24% em relação ao ano anterior." },
  { at: 10, en: "Enterprise adoption exceeded our forecast.", es: "La adopción empresarial superó nuestro pronóstico.", fr: "L'adoption en entreprise a dépassé nos prévisions.", de: "Die Unternehmensakzeptanz übertraf unsere Prognose.", ja: "エンタープライズ導入は予測を上回りました。", ar: "تجاوز اعتماد المؤسسات توقعاتنا.", zh: "企业采用超出了我们的预期。", pt: "A adoção empresarial superou nossa previsão." },
  { at: 15, en: "We continue to invest in edge inference.", es: "Seguimos invirtiendo en inferencia en el borde.", fr: "Nous continuons d'investir dans l'inférence en périphérie.", de: "Wir investieren weiter in Edge-Inferenz.", ja: "エッジ推論への投資を続けています。", ar: "نواصل الاستثمار في الاستدلال الطرفي.", zh: "我们继续投资边缘推理。", pt: "Continuamos investindo em inferência de borda." },
];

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

export function PlayerContainer({
  initialSubtitleStyle,
  src,
  title,
}: {
  initialSubtitleStyle?: SubtitleStyle;
  src?: string;
  title?: string;
} = {}) {
  const prefs = useMemo(() => loadPlayerPrefs(), []);
  const [playing, setPlaying] = useState(!src);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(src ? 0 : DURATION);
  const [volume, setVolume] = useState(75);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState(prefs.quality);
  const [subsOn, setSubsOn] = useState(prefs.subsOn);
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(() => {
    const base = initialSubtitleStyle ?? DEFAULT_SUBTITLE_STYLE;
    return { ...base, secondaryLang: prefs.secondaryLang || base.secondaryLang };
  });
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

  // Persist prefs
  useEffect(() => {
    savePlayerPrefs({
      quality,
      subsOn,
      secondaryLang: subtitleStyle.secondaryLang,
    });
  }, [quality, subsOn, subtitleStyle.secondaryLang]);

  const [summaryOpen, setSummaryOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [ccStyleOpen, setCcStyleOpen] = useState(false);
  const [uiVisible, setUiVisible] = useState(true);
  const [burstKey, setBurstKey] = useState(0);
  const [burstIcon, setBurstIcon] = useState<"play" | "pause">("play");
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // AI translation cache: lang -> string[] aligned to subtitleTrack index
  const [aiTranslations, setAiTranslations] = useState<Record<string, string[]>>({});
  const [translatingLang, setTranslatingLang] = useState<string | null>(null);
  const [translateProgress, setTranslateProgress] = useState(0);
  const translateFn = useServerFn(translateLines);

  const anyOverlayOpen = summaryOpen || chatOpen || helpOpen || qualityOpen || ccStyleOpen;
  const closeAllOverlays = useCallback(() => {
    setSummaryOpen(false);
    setChatOpen(false);
    setHelpOpen(false);
    setQualityOpen(false);
    setCcStyleOpen(false);
  }, []);

  // Fetch AI translation for non-builtin languages, chunked with live updates
  useEffect(() => {
    const lang = subtitleStyle.secondaryLang;
    if (!lang || lang === "off" || lang === "en") return;
    if ((BUILTIN_LANGS as string[]).includes(lang)) return;
    if (aiTranslations[lang]) return;
    if (translatingLang === lang) return;

    let cancelled = false;
    setTranslatingLang(lang);
    setTranslateProgress(2);

    const lines = subtitleTrack.map((c) => c.en);
    const CHUNK = 20;
    const chunks: { start: number; lines: string[] }[] = [];
    for (let i = 0; i < lines.length; i += CHUNK) {
      chunks.push({ start: i, lines: lines.slice(i, i + CHUNK) });
    }

    // Seed with source so subtitles never go blank while translating
    setAiTranslations((prev) => ({ ...prev, [lang]: [...lines] }));

    let done = 0;
    const CONCURRENCY = 3;
    let cursor = 0;
    const label = LANG_LABELS[lang] ?? lang;

    const runNext = async (): Promise<void> => {
      if (cancelled) return;
      const idx = cursor++;
      if (idx >= chunks.length) return;
      const c = chunks[idx];
      try {
        const r = await translateFn({
          data: { lines: c.lines, targetLang: lang, targetLabel: label, sourceLang: "en" },
        });
        if (cancelled) return;
        setAiTranslations((prev) => {
          const cur = prev[lang] ? [...prev[lang]] : [...lines];
          for (let j = 0; j < r.lines.length; j++) cur[c.start + j] = r.lines[j];
          return { ...prev, [lang]: cur };
        });
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("429")) toast.error("Rate limited", { description: "Please retry in a moment." });
        else if (msg.includes("402")) toast.error("AI credits exhausted", { description: "Add credits in workspace billing." });
        else toast.error("AI translation failed", { description: msg });
        cancelled = true;
        return;
      }
      done++;
      setTranslateProgress(Math.round((done / chunks.length) * 100));
      return runNext();
    };

    Promise.all(Array.from({ length: Math.min(CONCURRENCY, chunks.length) }, runNext))
      .then(() => {
        if (cancelled) return;
        setTranslateProgress(100);
        toast.success(`Translated to ${label}`);
      })
      .finally(() => {
        setTimeout(() => {
          if (!cancelled) {
            setTranslatingLang(null);
            setTranslateProgress(0);
          }
        }, 500);
      });

    return () => {
      cancelled = true;
    };
  }, [subtitleStyle.secondaryLang, aiTranslations, translatingLang, translateFn]);


  useEffect(() => {
    if (src) return; // real video drives its own time via events
    if (!playing) return;
    const id = setInterval(() => {
      setTime((t) => (t + 0.5 >= duration ? 0 : t + 0.5));
    }, 500);
    return () => clearInterval(id);
  }, [playing, src, duration]);

  // Sync volume/muted to real <video>
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, volume / 100));
    v.muted = muted;
  }, [volume, muted]);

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
    setPlaying((p) => {
      setBurstIcon(p ? "pause" : "play");
      setBurstKey((k) => k + 1);
      const v = videoRef.current;
      if (v) {
        if (p) v.pause();
        else void v.play().catch(() => {});
      }
      return !p;
    });
  }, []);

  const fs = useCallback(() => {
    if (!document.fullscreenElement) ref.current?.requestFullscreen?.();
    else document.exitFullscreen?.();
  }, []);

  // Idle auto-hide controls (full clean mode)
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

  // Any pointer down inside the player root that lands on the background
  // (not inside a menu button, popover, or control) closes open overlays.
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

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      wake();
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft": e.preventDefault(); seekBy(-5); break;
        case "ArrowRight": e.preventDefault(); seekBy(5); break;
        case "j": case "J": seekBy(-10); break;
        case "l": case "L": seekBy(10); break;
        case "ArrowUp": e.preventDefault(); setVolume((v) => Math.min(100, v + 5)); setMuted(false); break;
        case "ArrowDown": e.preventDefault(); setVolume((v) => Math.max(0, v - 5)); break;
        case "m": case "M": setMuted((m) => !m); break;
        case "c": case "C": setSubsOn((s) => !s); break;
        case "s": case "S": setSummaryOpen((s) => !s); break;
        case "f": case "F": fs(); break;
        case "Escape": if (anyOverlayOpen) closeAllOverlays(); break;
        case "?": setHelpOpen((h) => !h); break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePlay, seekBy, fs, wake, anyOverlayOpen, closeAllOverlays]);

  const activeIdx = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < subtitleTrack.length; i++) {
      if (time >= subtitleTrack[i].at) idx = i;
    }
    return idx;
  }, [time]);
  const active = subtitleTrack[activeIdx];
  const progress = duration > 0 ? (time / duration) * 100 : 0;
  const buffered = Math.min(100, progress + 8);
  const controlsHidden = !uiVisible && playing && !anyOverlayOpen;

  const lang = subtitleStyle.secondaryLang;
  let secondaryText: string | undefined;
  if (lang && lang !== "off") {
    if (lang === "en") {
      secondaryText = active.en;
    } else if ((BUILTIN_LANGS as string[]).includes(lang)) {
      secondaryText = active[lang as BuiltInLang];
    } else if (aiTranslations[lang]) {
      secondaryText = aiTranslations[lang][activeIdx];
    } else if (translatingLang === lang) {
      secondaryText = undefined;
    }
  }

  return (
    <div
      ref={ref}
      onMouseMove={wake}
      onPointerDown={rootPointerDown}
      onMouseLeave={() => {
        if (playing && !anyOverlayOpen) setUiVisible(false);
      }}
      onDoubleClick={fs}
      className="group/player relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
      style={{ aspectRatio: "16/9", cursor: controlsHidden ? "none" : "default" }}
    >
      {src ? (
        <video
          ref={videoRef}
          src={src}
          autoPlay={false}
          playsInline
          preload="metadata"
          onClick={smartVideoClick}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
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

      {/* Watermark / title */}
      <motion.div
        animate={{ opacity: uiVisible ? 1 : 0, y: uiVisible ? 0 : -6 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute left-5 top-5 z-10"
      >
        <div className="text-xs font-medium uppercase tracking-widest text-white/50">
          {src ? "Now playing" : "Live · Aurora Labs"}
        </div>
        <div className="text-lg font-semibold text-white">
          {title ?? "Q3 Earnings Call"}
        </div>
      </motion.div>

      {/* Keyboard hint button */}
      <motion.button
        animate={{ opacity: uiVisible ? 1 : 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => { e.stopPropagation(); setHelpOpen((h) => !h); }}
        className="absolute right-5 top-5 z-20 grid h-8 w-8 place-items-center rounded-md border border-white/10 bg-black/40 text-white/70 backdrop-blur transition hover:bg-white/10 hover:text-white"
        aria-label="Keyboard shortcuts"
      >
        <Keyboard className="h-4 w-4" />
      </motion.button>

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

      <SubtitleOverlay primary={active.en} secondary={secondaryText} visible={subsOn} style={subtitleStyle} />

      {/* AI translation progress banner */}
      <AnimatePresence>
        {translatingLang && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.25 }}
            data-player-overlay
            className="pointer-events-none absolute left-1/2 top-6 z-30 w-[min(360px,86%)] -translate-x-1/2 rounded-xl border border-white/10 bg-black/70 p-3 backdrop-blur-xl"
          >
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-white">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                className="grid h-5 w-5 place-items-center rounded-full bg-white/10"
              >
                <Sparkles className="h-3 w-3 text-white" />
              </motion.span>
              Translating to {LANG_LABELS[translatingLang] ?? translatingLang}…
              <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-white/60" />
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-white/10">
              <motion.div
                animate={{ width: `${translateProgress}%` }}
                transition={{ duration: 0.25 }}
                className="h-full rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.6)]"
              />
            </div>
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
            className="absolute left-1/2 top-1/2 z-40 w-[min(340px,90%)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-black/80 p-5 backdrop-blur-2xl"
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
        className={uiVisible ? "" : "pointer-events-none"}
        data-player-controls
      >
        <PlayerControls
          playing={playing}
          onTogglePlay={togglePlay}
          progress={progress}
          buffered={buffered}
          onSeekPct={seekPct}
          volume={volume}
          onVolume={(v) => { setVolume(v); if (v > 0) setMuted(false); }}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          currentTime={fmt(time)}
          duration={fmt(duration)}
          durationSec={duration}
          highlights={highlights}
          quality={quality}
          onQuality={setQuality}
          onToggleSubs={() => setSubsOn((s) => !s)}
          subsOn={subsOn}
          subtitleStyle={subtitleStyle}
          onSubtitleStyleChange={setSubtitleStyle}
          onToggleSummary={() => setSummaryOpen((s) => !s)}
          summaryOpen={summaryOpen}
          onToggleChat={() => setChatOpen((c) => !c)}
          chatOpen={chatOpen}
          onFullscreen={fs}
          qualityOpen={qualityOpen}
          onQualityOpenChange={setQualityOpen}
          ccStyleOpen={ccStyleOpen}
          onCcStyleOpenChange={setCcStyleOpen}
        />
      </motion.div>

      <SummaryPanel
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        onSeek={seekTime}
      />

      <ChatOverlay open={chatOpen} onOpenChange={setChatOpen} onSeek={seekTime} />
    </div>
  );
}
