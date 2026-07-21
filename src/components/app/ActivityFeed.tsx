import { motion } from "framer-motion";
import { Languages, Code2, FileText, KeyRound, CheckCircle2, Eye } from "lucide-react";
import { activity } from "./mockData";

const iconMap = {
  translate: Languages,
  embed: Code2,
  summary: FileText,
  key: KeyRound,
  process: CheckCircle2,
  views: Eye,
} as const;

export function ActivityFeed() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Recent activity</h3>
        <button className="text-xs text-white/50 transition hover:text-white">View all</button>
      </div>
      <ul className="mt-4 space-y-1">
        {activity.map((a, i) => {
          const Icon = iconMap[a.type as keyof typeof iconMap] ?? FileText;
          return (
            <motion.li
              key={a.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition hover:bg-white/5"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5">
                <Icon className="h-4 w-4 text-white/70" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-white/90">{a.text}</p>
              </div>
              <span className="shrink-0 text-xs text-white/40">{a.time}</span>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}
