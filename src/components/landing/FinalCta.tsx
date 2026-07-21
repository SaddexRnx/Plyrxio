import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { Reveal } from "./motion-primitives";

export function FinalCta() {
  return (
    <section id="pricing" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <Reveal>
          <div className="glass relative overflow-hidden rounded-[2rem] p-10 text-center shadow-[var(--shadow-glow)] sm:p-16">
            <div className="pointer-events-none absolute inset-0 -z-10">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.19_295/0.35),transparent_60%)]" />
              <div className="absolute -left-16 top-1/2 h-56 w-56 -translate-y-1/2 rounded-full bg-[oklch(0.78_0.16_220/0.35)] blur-3xl animate-float" />
              <div className="absolute -right-16 top-1/3 h-56 w-56 rounded-full bg-[oklch(0.85_0.15_190/0.3)] blur-3xl animate-float [animation-delay:2s]" />
            </div>

            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-foreground/80 backdrop-blur">
              <Sparkles className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
              Free during beta · No credit card
            </div>
            <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              Ready to upgrade your <span className="text-gradient">media experience?</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              Join thousands of creators and developers already shipping smarter video.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                className="group h-14 rounded-full bg-gradient-to-r from-[oklch(0.72_0.19_295)] to-[oklch(0.78_0.16_220)] px-8 text-[16px] font-semibold text-[oklch(0.13_0.02_265)] shadow-[0_25px_60px_-15px_oklch(0.72_0.19_295/0.85)] hover:brightness-110"
              >
                Start Building for Free
                <ArrowRight className="ml-1.5 h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-14 rounded-full border-white/15 bg-white/5 px-6 text-[15px] font-medium text-foreground hover:bg-white/10 hover:text-foreground"
              >
                Talk to Sales
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
