import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { spark } from "./mockData";

function Sparkline({ data }: { data: number[] }) {
  const w = 120;
  const h = 36;
  const step = w / (data.length - 1);
  const points = data.map((d, i) => `${i * step},${h - d * h}`).join(" ");
  const area = `0,${h} ${points} ${w},${h}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-32">
      <defs>
        <linearGradient id={`g-${points.length}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="white" stopOpacity="0.35" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#g-${points.length})`} />
      <polyline
        points={points}
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  delta,
  seed,
}: {
  label: string;
  value: string;
  delta: string;
  seed: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/20 hover:bg-white/[0.05]"
    >
      <div className="pointer-events-none absolute inset-x-0 -top-24 h-40 bg-gradient-to-b from-white/[0.06] to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-white/50">
          {label}
        </span>
        <span className="inline-flex items-center gap-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white">
          <ArrowUpRight className="h-3 w-3" /> {delta}
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div className="text-3xl font-semibold tracking-tight text-white">{value}</div>
        <Sparkline data={spark(seed)} />
      </div>
    </motion.div>
  );
}
