import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UploadCloud, Link2, Cloud, X, HardDrive } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setLocalMedia } from "@/lib/localMedia";

export function UploadModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [url, setUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFile = (file: File) => {
    if (!file.type.startsWith("video/") && !file.type.startsWith("audio/")) {
      toast.error("Unsupported file", {
        description: `${file.name} is not a video or audio file.`,
      });
      return;
    }
    setLocalMedia(file);
    toast.success("Loaded — opening player", { description: file.name });
    onOpenChange(false);
    void navigate({ to: "/player-preview" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl overflow-hidden border-white/10 bg-[oklch(0.16_0_0)]/95 p-0 backdrop-blur-2xl [&>button.absolute]:hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <DialogTitle className="text-base font-semibold text-white">Ingest media</DialogTitle>
          <button
            onClick={() => onOpenChange(false)}
            className="grid h-8 w-8 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <Tabs defaultValue="upload">
            <TabsList className="grid w-full grid-cols-3 bg-white/5">
              <TabsTrigger value="upload">
                <UploadCloud className="mr-2 h-3.5 w-3.5" /> Upload File
              </TabsTrigger>
              <TabsTrigger value="url">
                <Link2 className="mr-2 h-3.5 w-3.5" /> Paste URL
              </TabsTrigger>
              <TabsTrigger value="cloud">
                <Cloud className="mr-2 h-3.5 w-3.5" /> Cloud Storage
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="mt-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  e.target.value = "";
                }}
              />
              <motion.div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFile(f);
                }}
                animate={{ scale: dragging ? 1.01 : 1 }}
                className={`relative grid place-items-center rounded-xl border-2 border-dashed p-12 text-center transition ${
                  dragging
                    ? "border-white/40 bg-white/[0.06]"
                    : "border-white/15 bg-white/[0.02]"
                }`}
              >
                <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/5">
                  <UploadCloud className="h-6 w-6 text-white/80" />
                </div>
                <h4 className="mt-4 text-base font-semibold text-white">
                  Drop your video here
                </h4>
                <p className="mt-1 text-sm text-white/50">
                  MP4, MOV, WebM, or audio · plays instantly in the preview
                </p>
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-5 bg-white text-black hover:bg-white/90"
                >
                  Browse files
                </Button>
              </motion.div>
            </TabsContent>


            <TabsContent value="url" className="mt-5 space-y-3">
              <label className="text-xs font-medium text-white/60">Source URL</label>
              <Input
                placeholder="https://youtube.com/watch?v=… or s3://bucket/file.mp4"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="border-white/10 bg-white/5"
              />
              <p className="text-xs text-white/40">
                Supports YouTube, Vimeo, HLS manifests, S3 URIs, and direct MP4.
              </p>
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    const trimmed = url.trim();
                    if (!trimmed) return;
                    try {
                      new URL(trimmed);
                    } catch {
                      toast.error("Invalid URL");
                      return;
                    }
                    try {
                      sessionStorage.setItem(
                        "omniplayer:localMedia",
                        JSON.stringify({
                          url: trimmed,
                          name: decodeURIComponent(
                            new URL(trimmed).pathname.split("/").pop() || trimmed,
                          ),
                          type: "",
                        }),
                      );
                    } catch { /* ignore */ }
                    toast.success("Opening in player");
                    onOpenChange(false);
                    void navigate({ to: "/player-preview" });
                  }}
                  className="bg-white text-black hover:bg-white/90"
                >
                  Ingest
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="cloud" className="mt-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { name: "Amazon S3", icon: HardDrive },
                  { name: "Google Drive", icon: Cloud },
                  { name: "Dropbox", icon: Cloud },
                  { name: "Azure Blob", icon: HardDrive },
                ].map((s) => (
                  <button
                    key={s.name}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-left transition hover:border-white/20 hover:bg-white/10"
                  >
                    <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/10">
                      <s.icon className="h-4 w-4 text-white/80" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{s.name}</div>
                      <div className="text-xs text-white/40">Connect account</div>
                    </div>
                  </button>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Re-export for AnimatePresence usage if desired
export { AnimatePresence };
