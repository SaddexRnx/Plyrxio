import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Play, Pause, Volume2, Maximize2, Sparkles, Globe, Languages } from "lucide-react";

const summaryPoints = [
  "Q3 revenue up 42% YoY, exceeding targets",
  "New edge inference cuts latency by 78%",
  "Team expanding into APAC and LATAM markets",
  "Product roadmap: neural dubbing shipping in Nov",
];

const subtitles = [
  { en: "The future of media is real-time and intelligent.", es: "El futuro de los medios es en tiempo real e inteligente." },
  { en: "Everything runs directly on your device.", es: "Todo se ejecuta directamente en tu dispositivo." },
  { en: "One line of code. Infinite possibilities.", es: "Una línea de código. Posibilidades infinitas." },
];

export function HeroMockup() {
  const [subIdx, setSubIdx] = useState(0);
  const [visiblePoints, setVisiblePoints] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setSubIdx((i) => (i + 1) % subtitles.length), 3800);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (visiblePoints >= summaryPoints.length) return;
    const t = setTimeout(() => setVisiblePoints((v) => v + 1), 700);
    return () => clearTimeout(t);
  }, [visiblePoints]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 80, damping: 18, delay: 0.4 }}
      className="relative mx-auto w-full max-w-5xl"
    >
      {/* glow */}
      <div className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.19_295/0.35),transparent_60%)] blur-2xl" />

      <div className="animate-float">
        <div className="glass glow-ring rounded-3xl p-3 sm:p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.7fr_1fr]">
            {/* Player */}
            <div className="relative overflow-hidden rounded-2xl bg-[oklch(0.1_0.02_265)] ring-1 ring-white/10">
              {/* Top chrome */}
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5">
                <div className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.7_0.2_25)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.85_0.16_90)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.75_0.18_150)]" />
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <Sparkles className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
                  OmniPlayer · Live
                </div>
              </div>

              {/* Video area */}
              <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-[oklch(0.28_0.08_290)] via-[oklch(0.22_0.06_260)] to-[oklch(0.18_0.04_220)]">
                {/* animated backdrop */}
                <div className="absolute inset-0 opacity-60">
                  <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-[oklch(0.72_0.19_295/0.5)] blur-3xl animate-float" />
                  <div className="absolute right-10 bottom-8 h-48 w-48 rounded-full bg-[oklch(0.78_0.16_220/0.45)] blur-3xl animate-float [animation-delay:1.5s]" />
                </div>

                {/* play button */}
                <div className="absolute inset-0 grid place-items-center">
                  <motion.div
                    whileHover={{ scale: 1.06 }}
                    className="grid h-16 w-16 place-items-center rounded-full bg-white/10 backdrop-blur-md ring-1 ring-white/20"
                  >
                    <Play className="h-7 w-7 translate-x-0.5 fill-white text-white" />
                  </motion.div>
                </div>

                {/* Language pill */}
                <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[10px] text-white/90 backdrop-blur-md ring-1 ring-white/10">
                  <Globe className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
                  EN → ES
                </div>

                {/* Subtitles */}
                <div className="absolute inset-x-4 bottom-16 flex flex-col items-center gap-1.5 text-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`en-${subIdx}`}
                      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                      transition={{ duration: 0.5 }}
                      className="rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm"
                    >
                      {subtitles[subIdx].en}
                    </motion.div>
                  </AnimatePresence>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`es-${subIdx}`}
                      initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                      className="rounded-md bg-[oklch(0.72_0.19_295/0.5)] px-2.5 py-1 text-[10.5px] font-medium text-white backdrop-blur-sm"
                    >
                      {subtitles[subIdx].es}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Controls */}
                <div className="absolute inset-x-3 bottom-2 flex items-center gap-2 rounded-lg bg-black/45 px-2.5 py-1.5 backdrop-blur-md ring-1 ring-white/10">
                  <Pause className="h-3.5 w-3.5 text-white" />
                  <div className="relative h-1 flex-1 rounded-full bg-white/15">
                    <div className="absolute inset-y-0 left-0 w-[42%] rounded-full bg-gradient-to-r from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)]" />
                    <div className="absolute left-[42%] top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md" />
                  </div>
                  <span className="text-[10px] tabular-nums text-white/80">4:12 / 9:58</span>
                  <Volume2 className="h-3.5 w-3.5 text-white/80" />
                  <Maximize2 className="h-3.5 w-3.5 text-white/80" />
                </div>
              </div>
            </div>

            {/* AI Summary panel */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.9 }}
              className="rounded-2xl bg-[oklch(0.18_0.02_265)]/80 p-4 ring-1 ring-white/10"
            >
              <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                <div className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[oklch(0.72_0.19_295)] to-[oklch(0.78_0.16_220)]">
                  <Sparkles className="h-3.5 w-3.5 text-[oklch(0.13_0.02_265)]" />
                </div>
                <div>
                  <div className="text-[12px] font-semibold">AI Summary</div>
                  <div className="text-[10px] text-muted-foreground">Generated in 1.2s · on-device</div>
                </div>
              </div>
              <ul className="mt-3 space-y-2.5">
                {summaryPoints.map((p, i) => (
                  <motion.li
                    key={p}
                    initial={{ opacity: 0, y: 8 }}
                    animate={i < visiblePoints ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                    transition={{ type: "spring", stiffness: 120, damping: 18 }}
                    className="flex gap-2 text-[11.5px] leading-snug text-foreground/85"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-br from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)]" />
                    {p}
                  </motion.li>
                ))}
              </ul>
              <div className="mt-4 flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-2 text-[10.5px] text-muted-foreground ring-1 ring-white/5">
                <Languages className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
                Translated to 12 languages
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
