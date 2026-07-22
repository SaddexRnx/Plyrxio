import { AnimatePresence, motion } from "framer-motion";
import { X, Languages, Sparkles, ShoppingBag, Cpu, ArrowRight, Type } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Video } from "./mockData";
import { SubtitleStyleControls } from "@/components/player/SubtitleSettings";
import { SubtitleOverlay } from "@/components/player/SubtitleOverlay";
import { DEFAULT_SUBTITLE_STYLE, type SubtitleStyle } from "@/components/player/subtitleStyle";
import { loadSubtitleStyle, saveSubtitleStyle } from "@/components/player/subtitleStorage";

function Row({
  icon: Icon,
  title,
  desc,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5">
          <Icon className="h-4 w-4 text-white/80" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-white">{title}</h4>
            {children}
          </div>
          <p className="mt-1 text-xs text-white/50">{desc}</p>
        </div>
      </div>
    </div>
  );
}

export function AIConfigPanel({
  video,
  onClose,
}: {
  video: Video | null;
  onClose: () => void;
}) {
  const [translate, setTranslate] = useState(true);
  const [summary, setSummary] = useState(true);
  const [shop, setShop] = useState(false);
  const [edge, setEdge] = useState(true);
  const [lang, setLang] = useState("es");
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);

  useEffect(() => {
    if (video) setStyle(loadSubtitleStyle(video.id));
  }, [video]);

  return (
    <AnimatePresence>
      {video && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-md flex-col border-l border-white/10 bg-[oklch(0.14_0_0)]/95 backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <div className="text-xs uppercase tracking-wider text-white/40">
                  Configure AI
                </div>
                <div className="line-clamp-1 text-sm font-semibold text-white">
                  {video.title}
                </div>
              </div>
              <button
                onClick={onClose}
                className="grid h-8 w-8 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              <Row
                icon={Languages}
                title="Live Translation"
                desc="Real-time subtitles and dubbing in 100+ languages."
              >
                <Switch checked={translate} onCheckedChange={setTranslate} />
              </Row>
              {translate && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="pl-12"
                >
                  <label className="text-xs text-white/50">Default language</label>
                  <Select value={lang} onValueChange={setLang}>
                    <SelectTrigger className="mt-1.5 border-white/10 bg-white/5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="es">Spanish</SelectItem>
                      <SelectItem value="fr">French</SelectItem>
                      <SelectItem value="de">German</SelectItem>
                      <SelectItem value="ja">Japanese</SelectItem>
                      <SelectItem value="pt">Portuguese</SelectItem>
                      <SelectItem value="zh">Chinese</SelectItem>
                    </SelectContent>
                  </Select>
                </motion.div>
              )}

              <Row
                icon={Sparkles}
                title="AI Summary & Chapters"
                desc="Auto-generated TL;DR, key chapters, and action items."
              >
                <Switch checked={summary} onCheckedChange={setSummary} />
              </Row>
              <Row
                icon={ShoppingBag}
                title="Shoppable Overlays"
                desc="Detect products in-frame and surface actionable overlays."
              >
                <Switch checked={shop} onCheckedChange={setShop} />
              </Row>
              <Row
                icon={Cpu}
                title="Edge-AI Mode"
                desc="Run inference in the viewer's browser for zero server cost."
              >
                <Switch checked={edge} onCheckedChange={setEdge} />
              </Row>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-3 flex items-center gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5">
                    <Type className="h-4 w-4 text-white/80" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">Caption defaults</h4>
                    <p className="text-xs text-white/50">
                      Applied to every embed unless overridden by a viewer.
                    </p>
                  </div>
                </div>

                <div className="relative mb-4 aspect-video overflow-hidden rounded-lg border border-white/10 bg-black">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_40%,oklch(0.32_0_0),oklch(0.14_0_0)_60%)]" />
                  <SubtitleOverlay
                    primary="Revenue grew 24% year over year."
                    secondary={style.secondaryLang === "off" ? undefined : "Los ingresos crecieron un 24% interanual."}
                    visible
                    style={style}
                  />
                </div>

                <SubtitleStyleControls style={style} onChange={setStyle} />
              </div>
            </div>

            <div className="border-t border-white/10 p-5">
              <Button
                onClick={() => {
                  saveSubtitleStyle(video.id, style);
                  toast.success("AI configuration saved", {
                    description: "You can now generate an embed for this video.",
                  });
                  onClose();
                }}
                className="w-full bg-white text-black hover:bg-white/90"
              >
                Save & Continue <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
