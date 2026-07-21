import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { Sidebar } from "@/components/app/Sidebar";
import { Topbar } from "@/components/app/Topbar";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Dashboard — OmniPlayer AI" },
      { name: "description", content: "Manage your media library, AI settings, and embeds." },
      { property: "og:title", content: "OmniPlayer AI Dashboard" },
      { property: "og:description", content: "Manage your media library, AI settings, and embeds." },
    ],
  }),
  component: AppLayout,
});

function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="flex min-h-screen w-full bg-[oklch(0.12_0_0)] text-white">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
