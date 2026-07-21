import { motion } from "framer-motion";
import { Play, MoreHorizontal, Loader2, AlertCircle, CheckCircle2, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Video } from "./mockData";

const statusStyle = {
  Ready: "bg-white/10 text-white",
  Processing: "bg-white/10 text-white/80",
  Error: "bg-red-500/15 text-red-300 border-red-500/30",
} as const;

const statusIcon = {
  Ready: CheckCircle2,
  Processing: Loader2,
  Error: AlertCircle,
} as const;

export function VideoCard({ v, onManage }: { v: Video; onManage: () => void }) {
  const Icon = statusIcon[v.status];
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.3 }}
      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-white/20"
    >
      <div
        className="relative aspect-video overflow-hidden"
        style={{ background: v.thumbGradient }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6))]" />
        <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover:opacity-100">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-black shadow-2xl">
            <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
          </div>
        </div>
        <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
          {v.duration}
        </span>
        <span
          className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-semibold ${statusStyle[v.status]}`}
        >
          <Icon className={`h-3 w-3 ${v.status === "Processing" ? "animate-spin" : ""}`} />
          {v.status}
        </span>
      </div>

      <div className="p-4">
        <h4 className="line-clamp-1 text-sm font-semibold text-white">{v.title}</h4>
        <div className="mt-1 flex items-center gap-2 text-xs text-white/50">
          <Languages className="h-3 w-3" />
          <span>{v.languages.join(" · ")}</span>
          <span className="ml-auto">{v.updatedAt}</span>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <Button
            onClick={onManage}
            size="sm"
            className="h-8 flex-1 bg-white text-black hover:bg-white/90"
          >
            Manage
          </Button>
          <button className="grid h-8 w-8 place-items-center rounded-md border border-white/10 text-white/60 transition hover:bg-white/5 hover:text-white">
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="relative aspect-video overflow-hidden bg-white/[0.04]">
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      </div>
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 rounded bg-white/10" />
        <div className="h-3 w-1/2 rounded bg-white/5" />
        <div className="mt-4 h-8 rounded bg-white/5" />
      </div>
    </div>
  );
}
