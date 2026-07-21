import { Link2, Settings2, Rocket } from "lucide-react";
import { Reveal, RevealGroup, RevealItem } from "./motion-primitives";

const steps = [
  { icon: Link2, title: "Paste or upload", desc: "Drop a URL, upload a file, or connect your cloud." },
  { icon: Settings2, title: "Configure AI", desc: "Toggle translation, summaries, lip-sync, and voice Q&A." },
  { icon: Rocket, title: "Copy & ship", desc: "Grab your embed code and go live in seconds." },
];

export function HowItWorks() {
  return (
    <section id="engine" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
              How it Works
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mx-auto mt-5 max-w-2xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
              Three simple steps. <span className="text-gradient">Zero friction.</span>
            </h2>
          </Reveal>
        </div>

        <RevealGroup className="relative mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* connecting line */}
          <div className="pointer-events-none absolute left-8 right-8 top-8 hidden h-px bg-gradient-to-r from-transparent via-white/15 to-transparent md:block" />
          {steps.map((s, i) => (
            <RevealItem key={s.title}>
              <div className="relative rounded-2xl border border-white/10 bg-[oklch(0.19_0.022_265)]/60 p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="relative grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.72_0.19_295)] to-[oklch(0.78_0.16_220)] shadow-[0_10px_30px_-10px_oklch(0.72_0.19_295/0.8)]">
                    <s.icon className="h-5 w-5 text-[oklch(0.13_0.02_265)]" />
                  </div>
                  <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground ring-1 ring-white/10">
                    Step {i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
