// SPDX-License-Identifier: MIT
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Logo } from "@/components/landing/Logo";

export const Route = createFileRoute("/legal")({
  component: LegalLayout,
});

function LegalLayout() {
  return (
    <div className="min-h-screen bg-[oklch(0.11_0_0)] text-white">
      <header className="mx-auto flex max-w-4xl items-center justify-between px-5 py-6">
        <Link to="/"><Logo /></Link>
        <nav className="flex gap-2 text-xs text-white/60">
          <Link to="/legal/terms" className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 hover:bg-white/10">Terms</Link>
          <Link to="/legal/privacy" className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 hover:bg-white/10">Privacy</Link>
          <Link to="/legal/dmca" className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 hover:bg-white/10">DMCA</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24">
        <Outlet />
      </main>
    </div>
  );
}
