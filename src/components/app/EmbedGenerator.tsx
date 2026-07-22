import { useEffect, useMemo, useState } from "react";
import { Copy, Check, Palette, Type } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { videos } from "./mockData";
import { SubtitleStyleControls } from "@/components/player/SubtitleSettings";
import { SubtitleOverlay } from "@/components/player/SubtitleOverlay";
import { DEFAULT_SUBTITLE_STYLE, type SubtitleStyle } from "@/components/player/subtitleStyle";
import { loadSubtitleStyle, saveSubtitleStyle } from "@/components/player/subtitleStorage";

const swatches = ["#FFFFFF", "#A78BFA", "#22D3EE", "#F472B6", "#34D399", "#FBBF24"];

export function EmbedGenerator() {
  const [videoId, setVideoId] = useState(videos[0].id);
  const [accent, setAccent] = useState("#FFFFFF");
  const [showSubs, setShowSubs] = useState(true);
  const [showSummary, setShowSummary] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);

  useEffect(() => {
    setStyle(loadSubtitleStyle(videoId));
  }, [videoId]);

  const updateStyle = (s: SubtitleStyle) => {
    setStyle(s);
    saveSubtitleStyle(videoId, s);
  };

  const snippets = useMemo(() => {
    const styleAttrs = `data-cc-size="${style.fontSize}" data-cc-theme="${style.theme}" data-cc-bg="${style.bgOpacity}" data-cc-pos="${style.position}"`;
    const opts = `data-video-id="${videoId}" data-accent="${accent}" data-subs="${showSubs}" data-summary="${showSummary}" ${styleAttrs}`;
    const query = `accent=${encodeURIComponent(accent)}&subs=${showSubs}&summary=${showSummary}&ccSize=${style.fontSize}&ccTheme=${style.theme}&ccBg=${style.bgOpacity}&ccPos=${style.position}`;
    return {
      html: `<script src="https://cdn.omniplayer.ai/v1/player.js" async></script>\n<div class="omniplayer" ${opts}></div>`,
      react: `import { OmniPlayer } from "@omniplayer/react";\n\n<OmniPlayer\n  videoId="${videoId}"\n  accent="${accent}"\n  subtitles={${showSubs}}\n  summary={${showSummary}}\n  captionStyle={{ fontSize: ${style.fontSize}, theme: "${style.theme}", bgOpacity: ${style.bgOpacity}, position: "${style.position}" }}\n/>`,
      iframe: `<iframe\n  src="https://embed.omniplayer.ai/${videoId}?${query}"\n  width="100%" height="480"\n  frameborder="0" allow="autoplay; fullscreen" allowfullscreen\n></iframe>`,
      wp: `[omniplayer id="${videoId}" accent="${accent}"]`,
    };
  }, [videoId, accent, showSubs, showSummary, style]);

  const copy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(key);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(null), 1500);
  };

  const CodeBlock = ({ tabKey, code }: { tabKey: string; code: string }) => (
    <div className="relative">
      <pre className="max-h-72 overflow-auto rounded-xl border border-white/10 bg-black/40 p-4 text-[12.5px] leading-relaxed text-white/90">
        <code>{code}</code>
      </pre>
      <Button
        size="sm"
        onClick={() => copy(tabKey, code)}
        className="absolute right-3 top-3 h-7 gap-1 bg-white text-black hover:bg-white/90"
      >
        {copied === tabKey ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        {copied === tabKey ? "Copied" : "Copy"}
      </Button>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div>
          <label className="text-xs font-medium uppercase tracking-wider text-white/50">
            Select video
          </label>
          <Select value={videoId} onValueChange={setVideoId}>
            <SelectTrigger className="mt-2 border-white/10 bg-white/5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {videos.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="html">
          <TabsList className="bg-white/5">
            <TabsTrigger value="html">HTML / Script</TabsTrigger>
            <TabsTrigger value="react">React / Vue</TabsTrigger>
            <TabsTrigger value="iframe">iFrame</TabsTrigger>
            <TabsTrigger value="wp" className="gap-2">
              WordPress <Badge className="h-4 bg-white/10 px-1.5 text-[10px] text-white/70">Soon</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="html" className="mt-4">
            <CodeBlock tabKey="html" code={snippets.html} />
          </TabsContent>
          <TabsContent value="react" className="mt-4">
            <CodeBlock tabKey="react" code={snippets.react} />
          </TabsContent>
          <TabsContent value="iframe" className="mt-4">
            <CodeBlock tabKey="iframe" code={snippets.iframe} />
          </TabsContent>
          <TabsContent value="wp" className="mt-4">
            <CodeBlock tabKey="wp" code={snippets.wp} />
          </TabsContent>
        </Tabs>
      </div>

      <aside className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div>
          <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/50">
            <Palette className="h-3.5 w-3.5" /> Accent color
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {swatches.map((s) => (
              <button
                key={s}
                onClick={() => setAccent(s)}
                className={`h-8 w-8 rounded-lg ring-2 ring-offset-2 ring-offset-[oklch(0.14_0_0)] transition ${
                  accent === s ? "ring-white" : "ring-transparent hover:ring-white/30"
                }`}
                style={{ background: s }}
                aria-label={s}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <label className="flex items-center justify-between text-sm text-white">
            Subtitles visible
            <Switch checked={showSubs} onCheckedChange={setShowSubs} />
          </label>
          <label className="flex items-center justify-between text-sm text-white">
            Summary panel
            <Switch checked={showSummary} onCheckedChange={setShowSummary} />
          </label>
        </div>

        <div className="space-y-3 border-t border-white/10 pt-4">
          <label className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/50">
            <Type className="h-3.5 w-3.5" /> Caption defaults
          </label>
          <SubtitleStyleControls style={style} onChange={updateStyle} />
        </div>

        <div className="rounded-xl border border-white/10 bg-black/40 p-3">
          <div className="text-[11px] uppercase tracking-wider text-white/40">Preview</div>
          <div
            className="relative mt-2 aspect-video overflow-hidden rounded-lg"
            style={{
              background: `linear-gradient(135deg, ${accent}22, transparent), linear-gradient(135deg, oklch(0.24 0 0), oklch(0.38 0 0))`,
              border: `1px solid ${accent}55`,
            }}
          >
            <SubtitleOverlay
              primary="Revenue grew 24% year over year."
              secondary={style.secondaryLang === "off" ? undefined : "Los ingresos crecieron un 24% interanual."}
              visible={showSubs}
              style={style}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
