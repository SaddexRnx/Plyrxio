import { Reveal } from "./motion-primitives";
import {
  Youtube, Cloud, HardDrive, Radio, Film, Music2, Twitch, Rss,
} from "lucide-react";

const sources = [
  { label: "MP4", icon: Film },
  { label: "MKV", icon: Film },
  { label: "HLS", icon: Radio },
  { label: "DASH", icon: Radio },
  { label: "YouTube", icon: Youtube },
  { label: "TikTok", icon: Music2 },
  { label: "X / Twitter", icon: Rss },
  { label: "Twitch", icon: Twitch },
  { label: "AWS S3", icon: Cloud },
  { label: "Google Drive", icon: Cloud },
  { label: "Dropbox", icon: HardDrive },
  { label: "WebRTC", icon: Radio },
  { label: "RTMP", icon: Radio },
  { label: "AVI", icon: Film },
];

function Chip({ label, Icon }: { label: string; Icon: typeof Film }) {
  return (
    <div className="mx-2 inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-foreground/85 backdrop-blur-md">
      <Icon className="h-4 w-4 text-[oklch(0.85_0.15_190)]" />
      {label}
    </div>
  );
}

export function UniversalIngestion() {
  const loop = [...sources, ...sources];
  return (
    <section className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 text-center sm:px-8">
        <Reveal>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
            Universal Ingestion
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
            Plays Everything. <span className="text-gradient">From Anywhere.</span>
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Don't worry about formats or hosting. Paste a link, upload a file, or connect your cloud.
            We handle the transcoding and delivery.
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.15} className="mt-12">
        <div className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-32 bg-gradient-to-r from-background to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-32 bg-gradient-to-l from-background to-transparent" />
          <div className="flex w-max animate-marquee">
            {loop.map((s, i) => (
              <Chip key={`${s.label}-${i}`} label={s.label} Icon={s.icon} />
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
