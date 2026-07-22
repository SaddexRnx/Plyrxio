import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VideoCard, VideoCardSkeleton } from "@/components/app/VideoCard";
import { UploadModal } from "@/components/app/UploadModal";
import { AIConfigPanel } from "@/components/app/AIConfigPanel";
import { videos, type Video } from "@/components/app/mockData";

export const Route = createFileRoute("/app/library")({
  head: () => ({
    meta: [
      { title: "Media Library — Plyrxio" },
      { name: "description", content: "Browse, upload, and manage videos prepared for Plyrxio AI playback." },
      { property: "og:title", content: "Plyrxio Media Library" },
      { property: "og:description", content: "Browse, upload, and manage videos prepared for AI playback." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MediaLibrary,
});

function MediaLibrary() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [active, setActive] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">Media Library</h1>
          <p className="mt-1 text-sm text-white/50">
            {videos.length} videos · Managed with AI in real time
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5">
            <button className="grid h-8 w-8 place-items-center rounded-md bg-white/10 text-white">
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button className="grid h-8 w-8 place-items-center rounded-md text-white/50 hover:text-white">
              <List className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={() => setUploadOpen(true)} className="bg-white text-black hover:bg-white/90">
            <Plus className="mr-1 h-4 w-4" /> Upload
          </Button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <VideoCardSkeleton key={i} />)
          : videos.map((v) => <VideoCard key={v.id} v={v} onManage={() => setActive(v)} />)}
      </div>

      <UploadModal open={uploadOpen} onOpenChange={setUploadOpen} />
      <AIConfigPanel video={active} onClose={() => setActive(null)} />
    </div>
  );
}
