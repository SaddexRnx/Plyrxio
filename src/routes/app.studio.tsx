import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { AIConfigPanel } from "@/components/app/AIConfigPanel";
import { videos, type Video } from "@/components/app/mockData";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/studio")({
  head: () => ({
    meta: [
      { title: "AI Studio — Plyrxio" },
      { name: "description", content: "Tune Plyrxio AI captions, summaries, chapters, and video chat behavior." },
      { property: "og:title", content: "Plyrxio AI Studio" },
      { property: "og:description", content: "Tune AI captions, summaries, chapters, and video chat behavior." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AIStudio,
});

function AIStudio() {
  const [active, setActive] = useState<Video | null>(null);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">AI Studio</h1>
        <p className="mt-1 text-sm text-white/50">
          Fine-tune translation, summaries, overlays, and edge inference per video.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {videos.map((v) => (
          <div
            key={v.id}
            className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/20"
          >
            <div
              className="h-16 w-24 shrink-0 rounded-lg"
              style={{ background: v.thumbGradient }}
            />
            <div className="min-w-0 flex-1">
              <h4 className="line-clamp-1 text-sm font-semibold text-white">{v.title}</h4>
              <p className="text-xs text-white/50">
                {v.duration} · {v.languages.length} languages
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setActive(v)}
              className="bg-white text-black hover:bg-white/90"
            >
              <Sparkles className="mr-1 h-3.5 w-3.5" /> Configure
            </Button>
          </div>
        ))}
      </div>

      <AIConfigPanel video={active} onClose={() => setActive(null)} />
    </div>
  );
}
