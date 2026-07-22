import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, FileVideo, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PlayerContainer } from "@/components/player/PlayerContainer";
import { Logo } from "@/components/landing/Logo";
import {
  validateSubtitleStyleParams,
  type SubtitleStyleParams,
} from "@/components/player/subtitleStyleParams";
import { clearLocalMedia, getLocalMedia, setLocalMedia, type LocalMedia } from "@/lib/localMedia";

export const Route = createFileRoute("/player-preview")({
  validateSearch: (search: Record<string, unknown>): SubtitleStyleParams => ({
    ccSize: search.ccSize as SubtitleStyleParams["ccSize"],
    ccTheme: search.ccTheme as string | undefined,
    ccBg: search.ccBg as SubtitleStyleParams["ccBg"],
    ccPos: search.ccPos as string | undefined,
    fontSize: search.fontSize as SubtitleStyleParams["fontSize"],
    theme: search.theme as string | undefined,
    bgOpacity: search.bgOpacity as SubtitleStyleParams["bgOpacity"],
    position: search.position as string | undefined,
  }),
  head: () => ({
    meta: [
      { title: "Player Preview — OmniPlayer AI" },
      {
        name: "description",
        content:
          "See the embedded OmniPlayer experience — dual subtitles, AI summary, and voice chat.",
      },
      { property: "og:title", content: "OmniPlayer AI — Player Preview" },
      {
        property: "og:description",
        content: "Real-time translation, chapter highlights, and voice Q&A in one player.",
      },
    ],
  }),
  component: PlayerPreview,
});

function PlayerPreview() {
  const search = Route.useSearch();
  const { style, issues } = validateSubtitleStyleParams(search);

  useEffect(() => {
    if (issues.length === 0) return;
    toast.error(
      `${issues.length} invalid caption ${issues.length === 1 ? "parameter" : "parameters"} — using defaults`,
      {
        description: issues
          .map((i) => `${i.param}="${String(i.received)}" → ${i.fallback}`)
          .join(" · "),
      },
    );
  }, [issues]);

  return (
    <div className="min-h-screen bg-[oklch(0.12_0_0)] px-4 py-6 md:px-8 md:py-10">
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo />
        <Link
          to="/app"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </header>

      <main className="mx-auto mt-8 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Player Preview
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            This is exactly what your visitors will see when they embed OmniPlayer on
            any website. Try the controls, highlights, summary, and voice chat.
          </p>
          <p className="mt-2 max-w-2xl text-xs text-white/40">
            Backend styling API: append{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[11px] text-white/80">
              ?ccSize=20&amp;ccTheme=neon&amp;ccBg=70&amp;ccPos=top
            </code>{" "}
            to control captions.
          </p>
        </div>

        {issues.length > 0 && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-4 text-sm text-amber-100"
          >
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4" />
              Some caption parameters were invalid — safe defaults applied
            </div>
            <ul className="mt-2 space-y-1 text-xs text-amber-100/80">
              {issues.map((i) => (
                <li key={i.param} className="font-mono">
                  <span className="text-amber-200">{i.param}</span>=
                  <span className="text-white/80">"{String(i.received)}"</span>{" "}
                  — {i.reason}. Using{" "}
                  <span className="text-white">{String(i.fallback)}</span>.
                </li>
              ))}
            </ul>
          </div>
        )}

        <PlayerContainer initialSubtitleStyle={style} />


        <div className="mt-6 grid gap-3 text-xs text-white/50 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="text-white">Dual subtitles</div>
            <p className="mt-1">Real-time translation rendered inline.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="text-white">AI highlights</div>
            <p className="mt-1">Glowing dots surface important moments.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="text-white">Voice Q&A</div>
            <p className="mt-1">Hold the mic to ask about anything on-screen.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
