import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, FileVideo, Link2, Play, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { PlayerContainer } from "@/components/player/PlayerContainer";
import { Logo } from "@/components/landing/Logo";
import { CustomAiDialog } from "@/components/player/CustomAiDialog";
import { isCustomAiActive } from "@/lib/customAi";
import { DEFAULT_DEMO, pickRandomDemo } from "@/lib/demoVideos";
import {
  validateSubtitleStyleParams,
  type SubtitleStyleParams,
} from "@/components/player/subtitleStyleParams";
import { clearLocalMedia, getLocalMedia, setLocalMedia, type LocalMedia } from "@/lib/localMedia";

export const Route = createFileRoute("/player-preview")({
  validateSearch: (search: Record<string, unknown>): SubtitleStyleParams & { src?: string; title?: string; embed?: string } => ({
    ccSize: search.ccSize as SubtitleStyleParams["ccSize"],
    ccTheme: search.ccTheme as string | undefined,
    ccBg: search.ccBg as SubtitleStyleParams["ccBg"],
    ccPos: search.ccPos as string | undefined,
    fontSize: search.fontSize as SubtitleStyleParams["fontSize"],
    theme: search.theme as string | undefined,
    bgOpacity: search.bgOpacity as SubtitleStyleParams["bgOpacity"],
    position: search.position as string | undefined,
    src: typeof search.src === "string" ? search.src : undefined,
    title: typeof search.title === "string" ? search.title : undefined,
    embed: search.embed != null ? String(search.embed).replace(/^"|"$/g, "") : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Player Preview — Plyrxio" },
      {
        name: "description",
        content:
          "See the embedded Plyrxio experience — dual subtitles, AI summary, and voice chat.",
      },
      { property: "og:title", content: "Plyrxio — Player Preview" },
      {
        property: "og:description",
        content: "Real-time translation, chapter highlights, and voice Q&A in one player.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayerPreview,
});

// Rotated per page load — see pickRandomDemo().

function PlayerPreview() {
  const search = Route.useSearch();
  const { style, issues } = validateSubtitleStyleParams(search);
  const isEmbed = search.embed === "1" || search.embed === "true";
  const [media, setMedia] = useState<LocalMedia | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const [customAiOn, setCustomAiOn] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Rotate demo after hydration unless the caller pinned one via ?src=.
  const [demo, setDemo] = useState(DEFAULT_DEMO);
  useEffect(() => { setCustomAiOn(isCustomAiActive()); }, [aiDialogOpen]);

  useEffect(() => {
    if (!search.src) setDemo(pickRandomDemo());
  }, [search.src]);

  useEffect(() => {
    setMedia(getLocalMedia());
  }, []);

  // Auto-load ?src=... for iframe embeds
  useEffect(() => {
    if (!search.src) return;
    void playUrl(search.src);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.src]);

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

  const onPickFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("video/") && !f.type.startsWith("audio/")) {
      toast.error("Unsupported file", { description: f.name });
      return;
    }
    const m = setLocalMedia(f);
    setMedia(m);
    toast.success("Loaded", { description: f.name });
  };

  const playUrl = async (raw: string) => {
    const url = raw.trim();
    if (!url) return;
    try {
      new URL(url);
    } catch {
      toast.error("Invalid URL");
      return;
    }
    setResolvingUrl(true);
    try {
      const response = await fetch(`/api/public/resolve-media?url=${encodeURIComponent(url)}`);
      const result = (await response.json()) as {
        error?: string;
        title?: string;
        url?: string;
        poster?: string;
        sources?: Record<string, string>;
      };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Could not resolve this media URL.");
      const next: LocalMedia = {
        url: result.url,
        name: result.title ?? "Untitled media",
        type: "video/mp4",
        originalUrl: url,
        poster: result.poster,
        sources: result.sources,
      };
      setMedia(next);
      try { sessionStorage.setItem("plyrxio:localMedia", JSON.stringify(next)); } catch { /* ignore */ }
      toast.success("Media ready", { description: next.name });
    } catch (error) {
      toast.error("This URL cannot be played", {
        description: error instanceof Error ? error.message : "Use a direct media URL or upload a file.",
      });
    } finally {
      setResolvingUrl(false);
    }
  };

  const activeSrc = media?.url ?? demo.url;
  const activeTitle = media?.name ?? demo.title;


  return (
    <div className={isEmbed ? "min-h-screen bg-black" : "min-h-screen bg-[oklch(0.12_0_0)] px-4 py-6 md:px-8 md:py-10"}>
      {!isEmbed && (
      <header className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo />
        <Link
          to="/app"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </header>
      )}

      <main className={isEmbed ? "" : "mx-auto mt-8 max-w-6xl"}>
        {!isEmbed && (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
                  Player Preview
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-white/50">
                  This is exactly what your visitors will see when they embed Plyrxio on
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
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="video/*,audio/*"
                  className="hidden"
                  onChange={(e) => {
                    onPickFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  onClick={() => setAiDialogOpen(true)}
                  className={`inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm transition ${
                    customAiOn
                      ? "bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                      : "bg-white/5 text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                  title="Bring your own AI (OpenAI-compatible endpoint)"
                >
                  <Sparkles className="h-4 w-4" />
                  {customAiOn ? "Custom AI on" : "Custom AI"}
                </button>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white text-black px-3 py-2 text-sm font-medium transition hover:bg-white/90"
                >
                  <FileVideo className="h-4 w-4" />
                  {media ? "Change file" : "Load a local file"}
                </button>
                {media && (
                  <button
                    onClick={() => {
                      clearLocalMedia();
                      setMedia(null);
                      toast.success("Cleared — showing demo");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-2 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
                    aria-label="Clear file"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="mb-4 flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs text-white/50 sm:min-w-[110px]">
                <Link2 className="h-4 w-4" /> Play any URL
              </div>
              <input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void playUrl(urlInput);
                }}
                placeholder="https://.../video.mp4"
                className="flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
              />
              <button
                onClick={() => void playUrl(urlInput)}
                disabled={resolvingUrl}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-medium text-black transition hover:bg-white/90"
              >
                <Play className="h-4 w-4" /> {resolvingUrl ? "Resolving…" : "Play"}
              </button>
            </div>

            <div className="mb-4 truncate text-xs text-white/50">
              {media ? "Playing:" : "Demo:"}{" "}
              <span className="text-white/80">{activeTitle}</span>
            </div>
          </>
        )}

        {!isEmbed && issues.length > 0 && (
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

        <PlayerContainer
          key={activeSrc}
          initialSubtitleStyle={style}
          src={activeSrc}
          title={search.title ?? activeTitle}
          isDemo={!media}
          sources={media?.sources}
          poster={media?.poster}
        />

        {!isEmbed && (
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
        )}
      </main>
      <CustomAiDialog open={aiDialogOpen} onOpenChange={setAiDialogOpen} />
    </div>
  );
}
