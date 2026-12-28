import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PlayerContainer } from "@/components/player/PlayerContainer";
import { DEFAULT_DEMO, pickRandomDemo } from "@/lib/demoVideos";
import { DEFAULT_CUSTOM_AI, setEmbedAi } from "@/lib/customAi";
import {
  validateSubtitleStyleParams,
  type SubtitleStyleParams,
} from "@/components/player/subtitleStyleParams";
import { getLocalMedia, setLocalMedia, type LocalMedia } from "@/lib/localMedia";
import { FileVideo, Link2, Play } from "lucide-react";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/embed")({
  validateSearch: (
    s: Record<string, unknown>,
  ): SubtitleStyleParams & { k?: string; id?: string; src?: string; title?: string } => ({
    ccSize: s.ccSize as SubtitleStyleParams["ccSize"],
    ccTheme: s.ccTheme as string | undefined,
    ccBg: s.ccBg as SubtitleStyleParams["ccBg"],
    ccPos: s.ccPos as string | undefined,
    fontSize: s.fontSize as SubtitleStyleParams["fontSize"],
    theme: s.theme as string | undefined,
    bgOpacity: s.bgOpacity as SubtitleStyleParams["bgOpacity"],
    position: s.position as string | undefined,
    k: typeof s.k === "string" ? s.k : undefined,
    id: typeof s.id === "string" ? s.id : undefined,
    src: typeof s.src === "string" ? s.src : undefined,
    title: typeof s.title === "string" ? s.title : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Plyrxio — AI Media Player" },
      {
        name: "description",
        content:
          "Embedded Plyrxio AI media player with real-time subtitle extraction, translation, and voice chat.",
      },
      { property: "og:title", content: "Plyrxio — AI Media Player" },
      {
        property: "og:description",
        content:
          "Embedded Plyrxio AI media player with real-time subtitle extraction, translation, and voice chat.",
      },
      { property: "og:url", content: `${SITE_URL}/embed` },
      { name: "robots", content: "noindex" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", href: "/logo.svg", type: "image/svg+xml" },
      { rel: "canonical", href: `${SITE_URL}/embed` },
    ],
  }),
  component: EmbedPage,
});

/** The site this player is embedded in, or our own host when opened directly. */
function parentHost(): string {
  if (window.parent === window) return window.location.hostname;
  const parent = window.location.ancestorOrigins?.[0] || document.referrer;
  try {
    return new URL(parent).hostname;
  } catch {
    return "";
  }
}

function EmbedPage() {
  const search = Route.useSearch();
  const { style } = validateSubtitleStyleParams(search);
  const [status, setStatus] = useState<"loading" | "ok" | "invalid" | "expired" | "blocked">(
    "loading",
  );
  const [reason, setReason] = useState("");
  const [media, setMedia] = useState<LocalMedia | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [resolving, setResolving] = useState(false);
  const [demo, setDemo] = useState(DEFAULT_DEMO);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMedia(getLocalMedia());
    if (!search.src) setDemo(pickRandomDemo());
  }, [search.src]);

  useEffect(() => {
    const token = search.id ?? search.k;
    if (!token) {
      setStatus("invalid");
      return;
    }
    const qs = search.id
      ? `id=${encodeURIComponent(search.id)}`
      : `k=${encodeURIComponent(search.k!)}`;
    const parent = parentHost();
    fetch(`/api/public/embed-resolve?${qs}&parent=${encodeURIComponent(parent)}`)
      .then(async (r) => {
        const b = await r.json().catch(() => ({}));
        if (!r.ok || !b.ok) {
          setReason(typeof b.error === "string" ? b.error : "");
          setStatus(b.code === "expired" ? "expired" : b.code ? "blocked" : "invalid");
          return;
        }
        const ownerHasKey = !!b.ai?.enabled;
        if (ownerHasKey) {
          // Route AI calls through owner's key, attributed to this embed project.
          const proxyKey = search.id ? `__embed_id:${search.id}` : `__embed:${search.k}`;
          setEmbedAi(
            {
              ...DEFAULT_CUSTOM_AI,
              enabled: true,
              baseUrl: b.ai.baseUrl,
              apiKey: proxyKey,
              model: b.ai.defaultModel,
              models: b.ai.models,
              backupModels: b.ai.backupModels,
            },
            parent,
          );
        }
        setStatus("ok");
      })
      .catch(() => {
        setReason("Couldn't reach Plyrxio. Check your connection and reload.");
        setStatus("invalid");
      });
    return () => setEmbedAi(null);
  }, [search.k, search.id]);

  const playUrl = async (raw: string) => {
    const url = raw.trim();
    if (!url) return;
    try {
      new URL(url);
    } catch {
      toast.error("Invalid URL");
      return;
    }
    setResolving(true);
    try {
      const r = await fetch(`/api/public/resolve-media?url=${encodeURIComponent(url)}`);
      const res = (await r.json()) as {
        url?: string;
        title?: string;
        poster?: string;
        sources?: Record<string, string>;
        error?: string;
      };
      if (!r.ok || !res.url) throw new Error(res.error ?? "Could not resolve URL");
      const next: LocalMedia = {
        url: res.url,
        name: res.title ?? "Media",
        type: "video/mp4",
        originalUrl: url,
        poster: res.poster,
        sources: res.sources,
      };
      setMedia(next);
      try {
        sessionStorage.setItem("plyrxio:localMedia", JSON.stringify(next));
      } catch {
        /* ignore */
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setResolving(false);
    }
  };

  const onFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("video/") && !f.type.startsWith("audio/")) {
      toast.error("Unsupported file");
      return;
    }
    setMedia(setLocalMedia(f));
  };

  if (status === "loading")
    return (
      <div className="grid min-h-screen place-items-center bg-black text-white/70 text-sm">
        Loading…
      </div>
    );
  if (status !== "ok")
    return (
      <div className="grid min-h-screen place-items-center bg-black p-6 text-center text-white">
        <div>
          <div className="text-2xl font-semibold">
            {status === "expired"
              ? "This trial has expired"
              : status === "blocked"
                ? "This player isn't available here"
                : "This player couldn't load"}
          </div>
          <p className="mt-2 text-sm text-white/60">
            {status === "expired"
              ? "Ask the owner to renew their Plyrxio trial to keep this player active."
              : reason || "The embed link is missing its id. Copy it again from the dashboard."}
          </p>
          <a
            href="/"
            className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-sm font-medium text-black"
          >
            Start your own free trial
          </a>
        </div>
      </div>
    );

  const activeSrc = search.src ?? media?.url ?? demo.url;
  const activeTitle = search.title ?? media?.name ?? demo.title;

  return (
    <div className="min-h-screen bg-black">
      <h1 className="sr-only">Plyrxio AI Media Player</h1>
      <div className="mx-auto flex max-w-5xl flex-col gap-2 p-2 sm:p-3">
        <PlayerContainer
          key={activeSrc}
          initialSubtitleStyle={style}
          src={activeSrc}
          title={activeTitle}
          isDemo={!media && !search.src}
          sources={media?.sources}
          poster={media?.poster}
        />
        <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2 text-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-white/50 sm:min-w-[90px]">
            <Link2 className="h-3.5 w-3.5" /> Play URL
          </div>
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void playUrl(urlInput)}
            placeholder="https://…/video.mp4"
            className="flex-1 rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
          />
          <button
            onClick={() => void playUrl(urlInput)}
            disabled={resolving}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 font-medium text-black hover:bg-white/90 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" /> {resolving ? "…" : "Play"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/*,audio/*"
            className="hidden"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-white/80 hover:bg-white/10"
          >
            <FileVideo className="h-3.5 w-3.5" /> File
          </button>
        </div>
      </div>
    </div>
  );
}
