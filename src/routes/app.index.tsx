import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Plus, ArrowRight } from "lucide-react";
import { StatCard } from "@/components/app/StatCard";
import { ActivityFeed } from "@/components/app/ActivityFeed";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/")({
  head: () => ({
    meta: [
      { title: "Workspace Overview — Plyrxio" },
      { name: "description", content: "Monitor Plyrxio videos, embeds, translations, and workspace activity." },
      { property: "og:title", content: "Plyrxio Workspace Overview" },
      { property: "og:description", content: "Monitor videos, embeds, translations, and workspace activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardHome,
});

function DashboardHome() {
  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Welcome back, Alex
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Here's what's happening across your Plyrxio workspace today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/integrations">
            <Button variant="outline" className="border-white/15 bg-white/5 hover:bg-white/10">
              Generate Embed <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
          <Link to="/app/library">
            <Button className="bg-white text-black hover:bg-white/90">
              <Plus className="mr-1 h-4 w-4" /> New Video
            </Button>
          </Link>
        </div>
      </motion.header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Videos" value="248" delta="12%" seed={7} />
        <StatCard label="Watch Time" value="18.4K hrs" delta="24%" seed={19} />
        <StatCard label="AI Translations" value="9,214" delta="38%" seed={41} />
        <StatCard label="Active Embeds" value="126" delta="6%" seed={83} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ActivityFeed />
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h3 className="text-sm font-semibold text-white">Quick actions</h3>
          <p className="mt-1 text-xs text-white/50">Get to production in seconds.</p>
          <div className="mt-4 space-y-2">
            {[
              { to: "/app/library", label: "Upload a video" },
              { to: "/app/studio", label: "Configure AI features" },
              { to: "/app/integrations", label: "Generate an embed" },
              { to: "/player-preview", label: "Preview the player" },
            ].map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="group flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5 text-sm text-white/80 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
              >
                <span>{a.label}</span>
                <ArrowRight className="h-4 w-4 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
