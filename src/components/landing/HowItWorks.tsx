import { Reveal, RevealGroup, RevealItem } from "./motion-primitives";

const steps = [
  {
    n: "01",
    title: "Paste or upload",
    desc: "Drop any video URL, upload a file, or connect a cloud source. Plyrxio handles the rest.",
  },
  {
    n: "02",
    title: "Configure AI",
    desc: "Toggle captions, translation, summaries, and chat — all running on the edge, no keys required.",
  },
  {
    n: "03",
    title: "Copy & ship",
    desc: "Grab a one-line embed and paste it into any site, block, or CMS.",
  },
];

export function HowItWorks() {
  return (
    <section id="engine" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
              How it works
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mx-auto mt-5 max-w-2xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
              Three simple steps. Zero friction.
            </h2>
          </Reveal>
        </div>

        <RevealGroup className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <RevealItem key={s.n}>
              <div className="group relative h-full rounded-2xl border border-white/10 bg-white/[0.02] p-8 transition hover:border-white/20 hover:bg-white/[0.04]">
                <div className="flex items-baseline justify-between border-b border-white/5 pb-6">
                  <span className="font-mono text-4xl font-bold tracking-tight text-foreground/90">
                    {s.n}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                    Step
                  </span>
                </div>
                <h3 className="mt-6 text-xl font-semibold tracking-tight text-foreground">
                  {s.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {s.desc}
                </p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
