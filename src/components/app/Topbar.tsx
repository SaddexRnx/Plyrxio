import { useRouterState } from "@tanstack/react-router";
import { Bell, Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const labels: Record<string, string> = {
  app: "Dashboard",
  library: "Media Library",
  studio: "AI Studio",
  integrations: "Integrations",
  keys: "API Keys",
  settings: "Settings",
};

export function Topbar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const parts = pathname.split("/").filter(Boolean);
  const crumbs = parts.length === 1 ? ["app"] : parts;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-white/5 bg-[oklch(0.14_0_0)]/70 px-6 backdrop-blur-xl">
      <nav className="flex items-center gap-2 text-sm">
        {crumbs.map((p, i) => (
          <div key={p + i} className="flex items-center gap-2">
            {i > 0 && <span className="text-white/20">/</span>}
            <span
              className={
                i === crumbs.length - 1 ? "font-medium text-white" : "text-white/50"
              }
            >
              {labels[p] ?? p}
            </span>
          </div>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            placeholder="Search videos, embeds, keys…"
            className="h-9 w-72 rounded-lg border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white placeholder:text-white/40 outline-none transition focus:border-white/20 focus:bg-white/10"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/40 md:inline-block">
            ⌘K
          </kbd>
        </div>

        <button className="relative grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white">
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-white" />
        </button>

        <Avatar className="h-9 w-9 ring-1 ring-white/10">
          <AvatarFallback className="bg-white/10 text-xs font-semibold text-white">
            AK
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
