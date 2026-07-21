import { motion } from "framer-motion";
import type { ReactNode } from "react";
import {
  Globe, Cpu, FastForward, ShoppingBag, Mic, ListChecks, ChevronDown,
  Check, Copy, ChevronRight, Sparkles,
} from "lucide-react";
import { Reveal, RevealGroup, RevealItem } from "./motion-primitives";

function BentoCard({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <RevealItem className={className}>
      <motion.div
        whileHover={{ y: -6, scale: 1.015 }}
        transition={{ type: "spring", stiffness: 250, damping: 20 }}
        className="group relative h-full overflow-hidden rounded-3xl border border-white/10 bg-[oklch(0.19_0.022_265)]/60 p-6 backdrop-blur-xl transition-colors hover:border-white/20"
      >
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: "radial-gradient(500px circle at var(--x,50%) var(--y,20%), oklch(0.72 0.19 295 / 0.15), transparent 60%)" }}
        />
        {children}
      </motion.div>
    </RevealItem>
  );
}

function Label({ icon: Icon, title, desc }: { icon: typeof Globe; title: string; desc: string }) {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 ring-1 ring-white/10">
          <Icon className="h-4 w-4 text-[oklch(0.85_0.15_190)]" />
        </div>
        <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

/* ---------- Mockups ---------- */

function TranslationMock() {
  return (
    <div className="relative aspect-[16/8] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[oklch(0.24_0.08_290)] via-[oklch(0.2_0.05_260)] to-[oklch(0.16_0.04_220)] ring-1 ring-white/10">
      <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[10px] text-white backdrop-blur-md ring-1 ring-white/10">
        <Globe className="h-3 w-3 text-[oklch(0.85_0.15_190)]" />
        Spanish <ChevronDown className="h-3 w-3 opacity-60" />
      </div>
      <div className="absolute left-3 top-3 rounded-md bg-[oklch(0.72_0.19_295/0.25)] px-2 py-0.5 text-[10px] font-medium text-white ring-1 ring-white/10">
        Neural Lip-Sync · ON
      </div>
      <div className="absolute inset-x-4 bottom-3 flex flex-col items-center gap-1.5 text-center">
        <div className="rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          "The mission begins at dawn."
        </div>
        <div className="rounded-md bg-[oklch(0.72_0.19_295/0.5)] px-2.5 py-1 text-[10.5px] font-medium text-white backdrop-blur-sm">
          "La misión comienza al amanecer."
        </div>
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <div className="h-14 w-14 rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur-md grid place-items-center">
          <div className="h-0 w-0 translate-x-0.5 border-y-[8px] border-y-transparent border-l-[12px] border-l-white" />
        </div>
      </div>
    </div>
  );
}

function EdgeMock() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[oklch(0.13_0.02_265)] ring-1 ring-white/10">
      <div className="flex items-center gap-1.5 border-b border-white/5 px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[oklch(0.7_0.2_25)]" />
        <span className="h-2 w-2 rounded-full bg-[oklch(0.85_0.16_90)]" />
        <span className="h-2 w-2 rounded-full bg-[oklch(0.75_0.18_150)]" />
        <div className="mx-auto rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">
          your-site.com
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 p-4">
        <div className="col-span-2 rounded-lg bg-gradient-to-br from-[oklch(0.28_0.08_290)] to-[oklch(0.18_0.04_220)] p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[10px] text-white/90">
              <span className="h-1.5 w-1.5 rounded-full bg-[oklch(0.75_0.18_150)] animate-pulse-soft" />
              GPU Active
            </div>
            <div className="text-[9px] text-white/60">WebGPU</div>
          </div>
          <div className="mt-4 space-y-1">
            {[80, 62, 44].map((w, i) => (
              <div key={i} className="h-1 rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  whileInView={{ width: `${w}%` }}
                  transition={{ duration: 1.2, delay: i * 0.15 }}
                  className="h-full rounded-full bg-gradient-to-r from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)]"
                />
              </div>
            ))}
          </div>
          <div className="mt-4 text-[10px] text-white/70">Inference: 12ms · $0.00 server cost</div>
        </div>
        <div className="rounded-lg bg-white/[0.03] p-3 ring-1 ring-white/5">
          <Cpu className="h-4 w-4 text-[oklch(0.85_0.15_190)]" />
          <div className="mt-2 text-[10px] text-muted-foreground">Model</div>
          <div className="text-[11px] font-semibold">Whisper-Edge</div>
          <div className="mt-3 text-[10px] text-muted-foreground">Runtime</div>
          <div className="text-[11px] font-semibold">Browser</div>
        </div>
      </div>
    </div>
  );
}

function TldrMock() {
  return (
    <div className="rounded-2xl bg-[oklch(0.13_0.02_265)] p-4 ring-1 ring-white/10">
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span>Original · 2h 14m</span>
        <span className="rounded-full bg-[oklch(0.72_0.19_295/0.2)] px-2 py-0.5 text-[oklch(0.85_0.15_190)]">
          TL;DR · 5m 20s
        </span>
      </div>
      <div className="mt-3 flex h-6 items-stretch gap-[2px] overflow-hidden rounded-md">
        {Array.from({ length: 40 }).map((_, i) => {
          const highlight = [4, 5, 12, 13, 22, 27, 28, 34].includes(i);
          return (
            <div
              key={i}
              className={`flex-1 ${
                highlight
                  ? "bg-gradient-to-b from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)] shadow-[0_0_10px_oklch(0.72_0.19_295/0.6)]"
                  : "bg-white/[0.06]"
              }`}
            />
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>Intro · skipped</span>
        <span>Highlights</span>
        <span>Outro · skipped</span>
      </div>
    </div>
  );
}

function ShoppableMock() {
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[oklch(0.2_0.05_240)] to-[oklch(0.14_0.03_220)] ring-1 ring-white/10">
      <div className="absolute right-3 top-3 flex items-center gap-2 rounded-xl bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[oklch(0.13_0.02_265)] shadow-lg">
        <div className="h-6 w-6 rounded-md bg-gradient-to-br from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)]" />
        <div className="flex flex-col leading-tight">
          <span>Nova Sneaker</span>
          <span className="text-[9px] font-normal text-muted-foreground">$129</span>
        </div>
        <button className="ml-1 rounded-md bg-[oklch(0.13_0.02_265)] px-2 py-1 text-[10px] font-semibold text-white">
          Add
        </button>
      </div>
      <div className="absolute bottom-3 left-3 max-w-[75%] rounded-lg bg-black/50 p-2 backdrop-blur-md ring-1 ring-white/10">
        <div className="flex items-center gap-1.5 text-[9.5px] text-white/70">
          <Copy className="h-3 w-3" /> Snippet @ 02:14
        </div>
        <pre className="mt-1 text-[10px] text-[oklch(0.85_0.15_190)]">
{`npm install nova-sneaker-sdk`}
        </pre>
      </div>
    </div>
  );
}

function VoiceMock() {
  return (
    <div className="rounded-2xl bg-[oklch(0.13_0.02_265)] p-4 ring-1 ring-white/10">
      <div className="flex items-center gap-2">
        <div className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[oklch(0.72_0.19_295)] to-[oklch(0.78_0.16_220)]">
          <span className="absolute inset-0 rounded-full bg-[oklch(0.72_0.19_295)]/40 animate-pulse-soft" />
          <Mic className="relative h-4 w-4 text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-end gap-0.5 h-6">
            {[3,7,4,9,5,8,4,10,6,3,7,5,8,4,6].map((h,i) => (
              <div key={i} className="w-1 rounded-full bg-gradient-to-t from-[oklch(0.72_0.19_295)] to-[oklch(0.85_0.15_190)]" style={{height:`${h*10}%`}}/>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-white/[0.05] px-3 py-2 text-[12px] text-foreground/90 ring-1 ring-white/5">
        "What did he say about the Q4 budget?"
      </div>
      <div className="mt-2 max-w-[90%] rounded-2xl rounded-tl-sm bg-[oklch(0.72_0.19_295/0.15)] px-3 py-2 text-[12px] text-foreground/90 ring-1 ring-[oklch(0.72_0.19_295)]/30">
        <div className="flex items-center gap-1 text-[10px] text-[oklch(0.85_0.15_190)]">
          <ChevronRight className="h-3 w-3" /> Jumping to 14:22
        </div>
        Budget increases 18% with focus on infra scaling.
      </div>
    </div>
  );
}

function SummaryMock() {
  return (
    <div className="rounded-2xl bg-[oklch(0.13_0.02_265)] p-4 ring-1 ring-white/10">
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-[oklch(0.85_0.15_190)]" />
        Auto-Chapters
      </div>
      <div className="mt-3 space-y-1.5">
        {[
          { t: "00:00", n: "Introduction" },
          { t: "03:12", n: "Product Demo" },
          { t: "11:48", n: "Q&A Session" },
          { t: "24:05", n: "Closing Remarks" },
        ].map((c) => (
          <div key={c.t} className="flex items-center justify-between rounded-md bg-white/[0.03] px-2.5 py-1.5 text-[11px] ring-1 ring-white/5">
            <span className="text-foreground/85">{c.n}</span>
            <span className="tabular-nums text-muted-foreground">{c.t}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <Check className="h-3 w-3 text-[oklch(0.75_0.18_150)]" /> Exported to Notion · Markdown · PDF
      </div>
    </div>
  );
}

/* ---------- Section ---------- */

export function BentoGrid() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
              Killer Features
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
              Every superpower a modern player <span className="text-gradient">could possibly need.</span>
            </h2>
          </Reveal>
        </div>

        <RevealGroup className="mt-14 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-6">
          {/* Card 1 - Large */}
          <BentoCard className="md:col-span-4">
            <TranslationMock />
            <Label
              icon={Globe}
              title="AI Live Translation & Dubbing"
              desc="Instant subtitles and neural lip-sync dubbing across 100+ languages, powered by on-device speech-to-speech models."
            />
          </BentoCard>

          {/* Card 2 */}
          <BentoCard className="md:col-span-2">
            <EdgeMock />
            <Label
              icon={Cpu}
              title="Edge-AI Processing"
              desc="Runs directly in the user's browser. Zero server costs, zero data leaving the device."
            />
          </BentoCard>

          {/* Card 3 */}
          <BentoCard className="md:col-span-2">
            <TldrMock />
            <Label
              icon={FastForward}
              title="Smart TL;DR Playback"
              desc="AI skips intros and tangents. Watch the 5-minute version of a 2-hour video."
            />
          </BentoCard>

          {/* Card 4 */}
          <BentoCard className="md:col-span-2">
            <ShoppableMock />
            <Label
              icon={ShoppingBag}
              title="Shoppable & Actionable Video"
              desc="Interactive CTAs, product cards, and code snippets synced to any timestamp."
            />
          </BentoCard>

          {/* Card 5 */}
          <BentoCard className="md:col-span-2">
            <VoiceMock />
            <Label
              icon={Mic}
              title="Talk to the Video"
              desc="RAG-powered voice Q&A. Ask anything and jump to the exact timestamp."
            />
          </BentoCard>

          {/* Card 6 */}
          <BentoCard className="md:col-span-4">
            <SummaryMock />
            <Label
              icon={ListChecks}
              title="Auto-Summarization & Chapters"
              desc="Generate structured summaries and chapters. Export to Notion, PDF, or Markdown in any language."
            />
          </BentoCard>
        </RevealGroup>
      </div>
    </section>
  );
}
