import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BarChart3, Eye, Film, Languages, Mic, Sparkles, Coins } from "lucide-react";
import { getMyAnalytics } from "@/lib/analytics.functions";

const WINDOWS = [7, 30, 90] as const;

export function AnalyticsTab() {
  const get = useServerFn(getMyAnalytics);
  const [days, setDays] = useState<(typeof WINDOWS)[number]>(30);
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", days],
    queryFn: () => get({ data: { days } }),
  });

  const t = data?.totals;
  const maxDay = Math.max(1, ...(data?.timeline.map((d) => d.views + d.translations) ?? [1]));

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/50">
          <BarChart3 className="h-3.5 w-3.5" /> Analytics
        </div>
        <div className="flex gap-1 rounded-md border border-white/10 bg-white/[0.03] p-0.5 text-xs">
          {WINDOWS.map((w) => (
            <button
              key={w}
              onClick={() => setDays(w)}
              className={`rounded px-2.5 py-1 ${days === w ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
            >
              {w}d
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={<Eye className="h-4 w-4" />}
          label="Player views"
          value={t?.playerViews ?? 0}
          loading={isLoading}
        />
        <StatCard
          icon={<Film className="h-4 w-4" />}
          label="Videos processed"
          value={t?.videosProcessed ?? 0}
          loading={isLoading}
        />
        <StatCard
          icon={<Languages className="h-4 w-4" />}
          label="Translations"
          value={t?.translationRequests ?? 0}
          loading={isLoading}
        />
        <StatCard
          icon={<Mic className="h-4 w-4" />}
          label="STT minutes"
          value={(t?.sttMinutes ?? 0).toFixed(1)}
          loading={isLoading}
        />
        <StatCard
          icon={<Sparkles className="h-4 w-4" />}
          label="AI chat / summaries"
          value={t?.aiChatRequests ?? 0}
          loading={isLoading}
        />
        <StatCard
          icon={<Coins className="h-4 w-4" />}
          label="AI credits (est.)"
          value={`$${(t?.credits ?? 0).toFixed(4)}`}
          loading={isLoading}
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-3 text-sm font-medium">Daily activity</div>
        {data?.timeline.length ? (
          <div className="flex h-40 items-end gap-px sm:gap-1">
            {data.timeline.map((d) => {
              const total = d.views + d.translations;
              const h = Math.round((total / maxDay) * 100);
              return (
                <div
                  key={d.date}
                  className="group flex h-full min-w-0 flex-1 justify-end flex-col items-center gap-1"
                  title={`${d.date}: ${d.views} views, ${d.translations} translations`}
                >
                  <div
                    className="w-full rounded-sm bg-gradient-to-t from-emerald-500/60 to-emerald-300/60"
                    style={{ height: `${h}%`, minHeight: total ? 2 : 0 }}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-white/40">
            {isLoading ? "Loading…" : "No activity yet"}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-3 text-sm font-medium">Top translation languages</div>
        {data?.topLanguages.length ? (
          <ul className="space-y-2">
            {data.topLanguages.map((l) => {
              const max = data.topLanguages[0].count;
              const pct = Math.round((l.count / max) * 100);
              return (
                <li key={l.lang} className="flex items-center gap-3">
                  <span className="w-14 shrink-0 font-mono text-xs uppercase text-white/70">
                    {l.lang}
                  </span>
                  <div className="flex-1 rounded-full bg-white/5">
                    <div
                      className="h-2 rounded-full bg-emerald-400/70"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs tabular-nums text-white/60">
                    {l.count}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-6 text-center text-xs text-white/40">
            {isLoading ? "Loading…" : "No translations yet — try the player to see stats here."}
          </div>
        )}
      </div>
    </section>
  );
}

function StatCard({
  icon,
  label,
  value,
  loading,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex items-center gap-1.5 text-xs text-white/50">
        {icon} {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{loading ? "…" : value}</div>
    </div>
  );
}
