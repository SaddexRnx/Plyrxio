import { motion } from "framer-motion";
import { ArrowRight, Code2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroMockup } from "./HeroMockup";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-24">
      {/* Decorative floating orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.19_295/0.28),transparent_60%)] blur-2xl" />
        <div className="absolute -left-32 top-40 h-72 w-72 rounded-full bg-[oklch(0.78_0.16_220/0.15)] blur-3xl animate-float" />
        <div className="absolute right-0 top-64 h-80 w-80 rounded-full bg-[oklch(0.85_0.15_190/0.12)] blur-3xl animate-float [animation-delay:2s]" />
        {/* grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(oklch(1 0 0) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 70%)",
          }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-5 text-center sm:px-8">
        {/* Badge */}
        <motion.a
          href="#features"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
          className="group mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1.5 pl-2 pr-4 text-xs text-foreground/80 backdrop-blur-md transition hover:bg-white/10"
        >
          <span className="relative flex h-5 w-5 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-[oklch(0.85_0.15_190)]/50 animate-pulse-soft" />
            <Sparkles className="relative h-3 w-3 text-[oklch(0.85_0.15_190)]" />
          </span>
          Introducing Edge-AI Video Processing
          <ArrowRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5" />
        </motion.a>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: 80, damping: 20, delay: 0.1 }}
          className="mx-auto mt-6 max-w-4xl text-[44px] font-extrabold leading-[1.02] tracking-[-0.03em] sm:text-6xl md:text-7xl"
        >
          The Last Media Player
          <br />
          <span className="text-gradient">You'll Ever Need.</span>
        </motion.h1>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 100, damping: 22, delay: 0.25 }}
          className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg"
        >
          Universal playback for any source, real-time AI translation in 100+ languages,
          auto-summaries, and zero-cost edge processing. Embed it anywhere in one line of code.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 100, damping: 22, delay: 0.35 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <Button
            asChild
            size="lg"
            className="group h-12 rounded-full bg-white px-6 text-[15px] font-semibold text-black shadow-[0_18px_50px_-15px_rgba(255,255,255,0.4)] transition hover:bg-white/90"
          >
            <a href="#developers">
              <Code2 className="mr-2 h-4 w-4" />
              Get Embed Code
              <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 rounded-full border-white/15 bg-white/5 px-6 text-[15px] font-medium text-foreground backdrop-blur-md hover:bg-white/10 hover:text-foreground"
          >
            <a href="/player-preview">Try the Player</a>
          </Button>
        </motion.div>

        {/* Mockup */}
        <div className="mt-16 sm:mt-20">
          <HeroMockup />
        </div>
      </div>
    </section>
  );
}
