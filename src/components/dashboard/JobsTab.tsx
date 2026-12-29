// Jobs tab — lists user's background jobs with auto-refresh while any are active.
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listMyJobs } from "@/lib/jobs.functions";
import { Loader2, CheckCircle2, XCircle, Clock, RefreshCw } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
  queued: "bg-white/10 text-white/70",
  running: "bg-blue-500/20 text-blue-200",
  done: "bg-emerald-500/20 text-emerald-200",
  failed: "bg-orange-500/20 text-orange-200",
  dead: "bg-red-500/20 text-red-200",
};

function StatusIcon({ status }: { status: string }) {
  if (status === "running") return <Loader2 className="h-3.5 w-3.5 animate-spin" />;
  if (status === "done") return <CheckCircle2 className="h-3.5 w-3.5" />;
  if (status === "failed" || status === "dead") return <XCircle className="h-3.5 w-3.5" />;
  return <Clock className="h-3.5 w-3.5" />;
}

export function JobsTab() {
  const listJobs = useServerFn(listMyJobs);
  const { data, refetch, isFetching } = useQuery({
    queryKey: ["my-jobs"],
    queryFn: () => listJobs({ data: { limit: 30, offset: 0 } }),
    refetchInterval: (q) => {
      const rows = q.state.data?.rows ?? [];
      return rows.some((r) => r.status === "queued" || r.status === "running") ? 3000 : false;
    },
  });
  const rows = data?.rows ?? [];

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wide text-white/50">Background jobs</div>
          <div className="mt-1 text-lg font-semibold">Recent activity</div>
          <p className="mt-1 text-xs text-white/50">
            Translations and summaries run in the background and are cached — poll status via the
            API.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-white/10 bg-black/20 p-6 text-center text-sm text-white/50">
          No jobs yet. Enqueue one via the developer API or the player.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="pb-2 pr-3">Type</th>
                <th className="pb-2 pr-3">Status</th>
                <th className="pb-2 pr-3">Attempts</th>
                <th className="pb-2 pr-3">Created</th>
                <th className="pb-2">Error</th>
              </tr>
            </thead>
            <tbody className="text-white/80">
              {rows.map((j) => (
                <tr key={j.id} className="border-t border-white/5">
                  <td className="py-2 pr-3 font-mono text-xs">{j.type}</td>
                  <td className="py-2 pr-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${STATUS_STYLES[j.status] ?? "bg-white/10"}`}
                    >
                      <StatusIcon status={j.status} /> {j.status}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-xs text-white/60">{j.attempts}</td>
                  <td className="py-2 pr-3 text-xs text-white/60">
                    {new Date(j.created_at).toLocaleString()}
                  </td>
                  <td
                    className="py-2 text-xs text-orange-200/80 truncate max-w-[220px]"
                    title={j.error ?? ""}
                  >
                    {j.error ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
