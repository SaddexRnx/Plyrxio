import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Coins, Cpu, Cloud, Sparkles } from "lucide-react";
import { getMyUsageCosts } from "@/lib/usage.functions";
import { STT_PROVIDER_LABELS, type SttProviderId } from "@/lib/stt";

const PROVIDER_ICONS: Record<string, typeof Cpu> = {
  "browser-whisper": Cpu,
  "server-cloud": Cloud,
  "custom-openai": Sparkles,
  "builtin-ai": Cloud,
  "custom-openrouter": Sparkles,
};

export function CostsTab() {
  const load = useServerFn(getMyUsageCosts);
  const { data, isLoading } = useQuery({ queryKey: ["usage-costs"], queryFn: () => load() });

  if (isLoading) return <div className="text-sm text-white/50">Loading cost data…</div>;
  if (!data) return null;

  const t = data.totals;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Credits (30d)" value={t.credits.toFixed(3)} icon={Coins} />
        <Stat label="STT minutes" value={t.sttMinutes.toFixed(1)} icon={Cloud} />
        <Stat label="Tokens in" value={fmt(t.tokensIn)} icon={Sparkles} />
        <Stat label="Tokens out" value={fmt(t.tokensOut)} icon={Sparkles} />
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-3 text-sm font-semibold">Per-provider breakdown</div>
        {data.providers.length === 0 ? (
          <p className="text-sm text-white/50">
            No AI activity in the last 30 days yet. Costs appear here after you generate or
            translate captions.
          </p>
        ) : (
          <div className="space-y-2">
            {data.providers.map((p) => {
              const Icon = PROVIDER_ICONS[p.id] ?? Cloud;
              const label = STT_PROVIDER_LABELS[p.id as SttProviderId] ?? p.id;
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-white/60" />
                    <span className="text-white/90">{label}</span>
                    {p.id === "browser-whisper" && (
                      <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        FREE
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60">
                    <span>{p.events} calls</span>
                    {p.sttMinutes > 0 && <span>{p.sttMinutes.toFixed(1)} min</span>}
                    {p.tokensIn + p.tokensOut > 0 && (
                      <span>{fmt(p.tokensIn + p.tokensOut)} tokens</span>
                    )}
                    <span className="font-mono text-white/80">{p.credits.toFixed(4)} cr</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-xs text-white/40">
          Costs are estimates. Browser Whisper runs on-device with 0 network cost. Switch to it from
          the ✨ AI settings in the player when your device supports it.
        </p>
      </section>
    </div>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Cpu }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/50">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="mt-1 text-2xl font-semibold text-white/90">{value}</div>
    </div>
  );
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}
