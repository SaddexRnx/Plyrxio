import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { DEFAULT_DEMO, pickRandomDemo } from "@/lib/demoVideos";

export function HeroMockup() {
  const [demo, setDemo] = useState(DEFAULT_DEMO);
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
    setDemo(pickRandomDemo());
  }, []);
  const src = origin
    ? `${origin}/player-preview?embed=1&src=${encodeURIComponent(demo.url)}&title=${encodeURIComponent("Plyrxio · " + demo.title)}`
    : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 80, damping: 18, delay: 0.4 }}
      className="relative mx-auto w-full max-w-5xl"
    >
      <div className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.19_295/0.35),transparent_60%)] blur-2xl" />

      <div className="glass glow-ring rounded-3xl p-2 sm:p-3">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            Plyrxio · live player
          </div>
          <span className="w-16" />
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          <div style={{ position: "relative", paddingTop: "56.25%" }}>
            {src && (
              <iframe
                src={src}
                title="Plyrxio live demo"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                allow="autoplay; fullscreen; picture-in-picture; microphone; clipboard-write"
                allowFullScreen
              />
            )}
          </div>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        This is the actual Plyrxio player — same one you embed on your site.
      </p>
    </motion.div>
  );
}
