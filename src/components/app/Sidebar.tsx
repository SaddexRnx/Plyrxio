import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Film,
  Sparkles,
  Plug,
  KeyRound,
  Settings,
  ChevronLeft,
  PlayCircle,
} from "lucide-react";
import { Logo } from "@/components/landing/Logo";
import { cn } from "@/lib/utils";

const items: { to: "/app" | "/app/library" | "/app/studio" | "/app/integrations" | "/app/keys" | "/app/settings"; label: string; icon: typeof LayoutDashboard; exact?: boolean }[] = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/app/library", label: "Media Library", icon: Film },
  { to: "/app/studio", label: "AI Studio", icon: Sparkles },
  { to: "/app/integrations", label: "Integrations", icon: Plug },
  { to: "/app/keys", label: "API Keys", icon: KeyRound },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 248 }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className="sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-white/5 bg-[oklch(0.16_0_0)]/80 backdrop-blur-xl"
    >
      <div className="flex h-16 items-center justify-between px-4">
        {!collapsed ? (
          <Logo />
        ) : (
          <div className="mx-auto">
            <Logo className="[&>span]:hidden" />
          </div>
        )}
        <button
          onClick={onToggle}
          className="grid h-7 w-7 place-items-center rounded-md text-white/50 transition hover:bg-white/5 hover:text-white"
          aria-label="Toggle sidebar"
        >
          <ChevronLeft
            className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")}
          />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {items.map((item) => {
          const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition",
                active
                  ? "bg-white/10 text-white"
                  : "text-white/60 hover:bg-white/5 hover:text-white",
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-lg ring-1 ring-white/15"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <Icon className="relative h-4 w-4 shrink-0" />
              {!collapsed && (
                <span className="relative truncate font-medium">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <Link
          to="/player-preview"
          className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10"
        >
          <PlayCircle className="h-4 w-4" />
          {!collapsed && <span className="font-medium">Player Preview</span>}
        </Link>
      </div>
    </motion.aside>
  );
}
