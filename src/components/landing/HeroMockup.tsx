import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const EMBED_ORIGIN = "https://play-fluent-ai.lovable.app";
const DEMO_VIDEO = "https://vjs.zencdn.net/v/oceans.mp4";

export function HeroMockup() {
  const src = `${EMBED_ORIGIN}/player-preview?embed=1&src=${encodeURIComponent(DEMO_VIDEO)}&title=${encodeURIComponent("OmniPlayer · Live Demo")}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 80, damping: 18, delay: 0.4 }}
      className="relative mx-auto w-full max-w-5xl"
    >
      {/* glow */}
      <div className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.19_295/0.35),transparent_60%)] blur-2xl" />

      <div className="glass glow-ring rounded-3xl p-2 sm:p-3">
        {/* Top chrome */}
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.7_0.2_25)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.85_0.16_90)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[oklch(0.75_0.18_150)]" />
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Sparkles className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
            Real live player · try every feature below
          </div>
          <span className="w-16" />
        </div>

        {/* Real embedded player */}
        <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          <div style={{ position: "relative", paddingTop: "56.25%" }}>
            <iframe
              src={src}
              title="OmniPlayer live demo"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
              allow="autoplay; fullscreen; picture-in-picture; microphone; clipboard-write"
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        ⬆ This is the actual player — same one you embed on your site. Scroll down for the one-line snippet.
      </p>
    </motion.div>
  );
}
