import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PlayerControls, type Highlight } from "./PlayerControls";
import { SubtitleOverlay } from "./SubtitleOverlay";
import { SummaryPanel } from "./SummaryPanel";
import { ChatOverlay } from "./ChatOverlay";

const DURATION = 254; // seconds -> 04:14

const highlights: Highlight[] = [
  { pct: 9, label: "Introduction & agenda", time: "00:24" },
  { pct: 28, label: "Q3 revenue breakdown", time: "01:11" },
  { pct: 52, label: "Budget & operating margin", time: "02:12" },
  { pct: 74, label: "Product roadmap ahead", time: "03:08" },
  { pct: 92, label: "Analyst Q&A", time: "03:53" },
];

const subtitleTrack: { at: number; en: string; es: string }[] = [
  { at: 0, en: "Welcome to the Q3 investor update.", es: "Bienvenidos a la actualización del tercer trimestre." },
  { at: 5, en: "Revenue grew 24% year over year.", es: "Los ingresos crecieron un 24% interanual." },
  { at: 10, en: "Enterprise adoption exceeded our forecast.", es: "La adopción empresarial superó nuestro pronóstico." },
  { at: 15, en: "We continue to invest in edge inference.", es: "Seguimos invirtiendo en inferencia en el borde." },
];

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PlayerContainer() {
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(75);
  const [quality, setQuality] = useState("Auto");
  const [subsOn, setSubsOn] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [chatOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setTime((t) => (t + 0.5 >= DURATION ? 0 : t + 0.5));
    }, 500);
    return () => clearInterval(id);
  }, [playing]);

  const seekPct = (p: number) => setTime((p / 100) * DURATION);
  const seekTime = (mmss: string) => {
    const [m, s] = mmss.split(":").map(Number);
    setTime(m * 60 + s);
  };

  const active = [...subtitleTrack].reverse().find((s) => time >= s.at) ?? subtitleTrack[0];
  const progress = (time / DURATION) * 100;

  const fs = () => {
    if (ref.current?.requestFullscreen) ref.current.requestFullscreen();
  };

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
      style={{ aspectRatio: "16/9" }}
    >
      {/* Animated gradient "video" */}
      <div className="absolute inset-0">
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

      {/* Watermark / title */}
      <div className="absolute left-5 top-5 z-10">
        <div className="text-xs font-medium uppercase tracking-widest text-white/50">
          Live · Aurora Labs
        </div>
        <div className="text-lg font-semibold text-white">Q3 Earnings Call</div>
      </div>

      <SubtitleOverlay en={active.en} es={active.es} visible={subsOn} />

      <PlayerControls
        playing={playing}
        onTogglePlay={() => setPlaying((p) => !p)}
        progress={progress}
        onSeekPct={seekPct}
        volume={volume}
        onVolume={setVolume}
        currentTime={fmt(time)}
        duration={fmt(DURATION)}
        highlights={highlights}
        quality={quality}
        onQuality={setQuality}
        onToggleSubs={() => setSubsOn((s) => !s)}
        subsOn={subsOn}
        onToggleSummary={() => setSummaryOpen((s) => !s)}
        onToggleChat={() => {
          /* Chat toggles itself via its bubble */
        }}
        onFullscreen={fs}
      />

      <SummaryPanel
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        onSeek={seekTime}
      />

      <ChatOverlay onSeek={seekTime} />
      {chatOpen /* satisfy TS unused warning */ && null}
    </div>
  );
}
