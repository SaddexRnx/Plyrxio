import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Settings2,
  Captions,
  FileText,
  MessageSquare,
  Maximize2,
  PictureInPicture2,
  Check,
  Sparkles,
  MoreHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { SubtitleSettings } from "./SubtitleSettings";
import type { SubtitleStyle } from "./subtitleStyle";

export type Highlight = { pct: number; label: string; time: string };

export function PlayerControls({
  playing,
  onTogglePlay,
  progress,
  buffered = 0,
  onSeekPct,
  volume,
  onVolume,
  muted,
  onToggleMute,
  currentTime,
  duration,
  durationSec = 0,
  highlights,
  quality,
  onQuality,
  onToggleSubs,
  subsOn,
  onToggleSummary,
  summaryOpen,
  onToggleChat,
  chatOpen,
  onFullscreen,
  onPip,
  subtitleStyle,
  onSubtitleStyleChange,
  qualityOpen,
  onQualityOpenChange,
  ccStyleOpen,
  onCcStyleOpenChange,
  subtitleMode,
  onSubtitleModeChange,
  onOpenAiSettings,
  customAiOn,
}: {
  playing: boolean;
  onTogglePlay: () => void;
  progress: number;
  buffered?: number;
  onSeekPct: (p: number) => void;
  volume: number;
  onVolume: (v: number) => void;
  muted: boolean;
  onToggleMute: () => void;
  currentTime: string;
  duration: string;
  durationSec?: number;
  highlights: Highlight[];
  quality: string;
  onQuality: (q: string) => void;
  onToggleSubs: () => void;
  subsOn: boolean;
  onToggleSummary: () => void;
  summaryOpen: boolean;
  onToggleChat?: () => void;
  chatOpen?: boolean;
  onFullscreen: () => void;
  onPip?: () => void;
  subtitleStyle: SubtitleStyle;
  onSubtitleStyleChange: (s: SubtitleStyle) => void;
  qualityOpen?: boolean;
  onQualityOpenChange?: (open: boolean) => void;
  ccStyleOpen?: boolean;
  onCcStyleOpenChange?: (open: boolean) => void;
  subtitleMode: "single" | "double";
  onSubtitleModeChange: (mode: "single" | "double") => void;
  onOpenAiSettings?: () => void;
  customAiOn?: boolean;
}) {
  const [hoverPct, setHoverPct] = useState<number | null>(null);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const stop = (e: React.MouseEvent) => e.stopPropagation();
  const runMobileAction = (action?: () => void, close = true) => {
    action?.();
    if (close) setMobileToolsOpen(false);
  };

  return (
    <div
      onClick={stop}
      onPointerDown={stop}
      onDoubleClick={stop}
      className="absolute inset-x-0 bottom-0 z-50 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 pb-2 pt-10 sm:px-4 sm:pb-3 md:px-5"
    >
      {/* Progress bar */}
      <TooltipProvider delayDuration={100}>
        <div
          className="group relative h-6 cursor-pointer"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onSeekPct(((e.clientX - r.left) / r.width) * 100);
          }}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHoverPct(((e.clientX - r.left) / r.width) * 100);
          }}
          onMouseLeave={() => setHoverPct(null)}
        >
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/15 transition-[height] duration-150 group-hover:h-1.5">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-white/25"
              style={{ width: `${buffered}%` }}
            />
            <div
              className="relative h-full rounded-full bg-white transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Scrubber head */}
          <div
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow-[0_0_12px_rgba(255,255,255,0.7)] transition-opacity group-hover:opacity-100"
            style={{ left: `${progress}%` }}
          />

          {/* AI highlight dots */}
          {highlights.map((h) => (
            <Tooltip key={h.pct}>
              <TooltipTrigger asChild>
                <button
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${h.pct}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeekPct(h.pct);
                  }}
                  aria-label={h.label}
                >
                  <span className="block h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_6px_1px_rgba(255,255,255,0.6)] ring-1 ring-black/50 transition-transform hover:scale-150 group-hover:h-2 group-hover:w-2" />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="border-white/10 bg-black/90 text-white backdrop-blur"
              >
                <div className="text-xs font-semibold">{h.label}</div>
                <div className="text-[10px] text-white/50">{h.time}</div>
              </TooltipContent>
            </Tooltip>
          ))}

          {hoverPct !== null && (
            <div
              className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-white/90 backdrop-blur"
              style={{ left: `${hoverPct}%` }}
            >
              {formatPct(hoverPct, durationSec)}
            </div>
          )}
        </div>
      </TooltipProvider>

      {/* Buttons row */}
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-1 text-white sm:flex sm:gap-1.5 md:gap-2">
        <div className="flex min-w-0 items-center gap-1 sm:contents sm:gap-1.5 md:gap-2">
          <ControlButton onClick={onTogglePlay} label={playing ? "Pause" : "Play"}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={playing ? "pause" : "play"}
              initial={{ scale: 0.6, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.6, opacity: 0, rotate: 20 }}
              transition={{ duration: 0.15 }}
              className="grid place-items-center"
            >
              {playing ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="ml-0.5 h-4 w-4" fill="currentColor" />}
            </motion.span>
          </AnimatePresence>
          </ControlButton>

          <div className="group flex shrink-0 items-center gap-1 sm:gap-2">
            <ControlButton onClick={onToggleMute} label={muted ? "Unmute" : "Mute"}>
              {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </ControlButton>
            <input
              type="range"
              min={0}
              max={100}
              value={muted ? 0 : volume}
              onChange={(e) => onVolume(Number(e.target.value))}
              className="volume-slider hidden h-1 w-0 cursor-pointer appearance-none rounded-full bg-white/20 transition-all group-hover:w-20 md:block"
            />
          </div>

          <div className="hidden min-w-0 truncate font-mono text-[10px] text-white/80 min-[340px]:block sm:ml-1 sm:shrink-0 sm:text-xs">
            {currentTime} <span className="text-white/40">/</span> {duration}
          </div>
        </div>

        <ControlButton className="sm:hidden" onClick={onFullscreen} label="Fullscreen">
          <Maximize2 className="h-4 w-4" />
        </ControlButton>

        <button
          type="button"
          aria-label="More player tools"
          title="More player tools"
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            setMobileToolsOpen((open) => !open);
          }}
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-md transition sm:hidden ${
            mobileToolsOpen ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
          }`}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        <div className="col-span-3 grid grid-cols-6 gap-1 sm:hidden">
          <ControlButton active={subsOn} onClick={onToggleSubs} label="Captions">
            <Captions className="h-4 w-4" />
          </ControlButton>
          <SubtitleSettings
            style={subtitleStyle}
            onChange={onSubtitleStyleChange}
            open={ccStyleOpen}
            onOpenChange={onCcStyleOpenChange}
            subtitleMode={subtitleMode}
            onSubtitleModeChange={onSubtitleModeChange}
          />
          <ControlButton active={summaryOpen} onClick={onToggleSummary} label="Summary">
            <FileText className="h-4 w-4" />
          </ControlButton>
          {onToggleChat ? (
            <ControlButton active={chatOpen} onClick={onToggleChat} label="AI Chat">
              <MessageSquare className="h-4 w-4" />
            </ControlButton>
          ) : <span />}
          {onOpenAiSettings ? (
            <ControlButton active={customAiOn} onClick={onOpenAiSettings} label={customAiOn ? "AI provider custom on" : "AI provider"}>
              <Sparkles className="h-4 w-4" />
            </ControlButton>
          ) : <span />}
          {onPip ? (
            <ControlButton onClick={onPip} label="Picture in Picture">
              <PictureInPicture2 className="h-4 w-4" />
            </ControlButton>
          ) : <span />}
        </div>

        <div className="col-span-3 mt-1 hidden min-w-0 items-center gap-0.5 overflow-x-auto overscroll-contain no-scrollbar pr-1 sm:col-span-1 sm:mt-0 sm:ml-auto sm:flex sm:gap-1.5 md:gap-2 [&>*]:shrink-0">

          <ControlButton
            active={subsOn}
            onClick={onToggleSubs}
            label="Captions"
          >
            <Captions className="h-4 w-4" />
          </ControlButton>
           <SubtitleSettings
             style={subtitleStyle}
             onChange={onSubtitleStyleChange}
             open={ccStyleOpen}
             onOpenChange={onCcStyleOpenChange}
             subtitleMode={subtitleMode}
             onSubtitleModeChange={onSubtitleModeChange}
           />
          <ControlButton active={summaryOpen} onClick={onToggleSummary} label="Summary">
            <FileText className="h-4 w-4" />
          </ControlButton>
          <ControlButton className="max-sm:hidden" active={chatOpen} onClick={onToggleChat} label="AI Chat">
            <MessageSquare className="h-4 w-4" />
          </ControlButton>
          {onOpenAiSettings && (
            <ControlButton
              active={customAiOn}
              onClick={onOpenAiSettings}
              label={customAiOn ? "AI provider (custom on)" : "AI provider"}
            >
              <Sparkles className="h-4 w-4" />
            </ControlButton>
          )}

          <DropdownMenu open={qualityOpen} onOpenChange={onQualityOpenChange}>
            <DropdownMenuTrigger asChild>
              <button
                aria-label="Quality"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white/80 transition hover:bg-white/10 hover:text-white data-[state=open]:bg-white/15 data-[state=open]:text-white sm:h-9 sm:w-9"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              collisionPadding={12}
              className="min-w-[160px] max-h-[min(60vh,24rem)] overflow-y-auto overscroll-contain border-white/10 bg-black/90 text-white backdrop-blur-xl"
            >
              <DropdownMenuLabel className="text-xs text-white/40">
                Quality · <span className="text-white/70">{quality}</span>
              </DropdownMenuLabel>
              {["Auto", "1080p", "720p", "480p"].map((q) => (
                <DropdownMenuItem
                  key={q}
                  onSelect={() => onQuality(q)}
                  className={`flex items-center justify-between gap-4 ${quality === q ? "text-white" : "text-white/70"}`}
                >
                  <span>{q}</span>
                  {quality === q && <Check className="h-3.5 w-3.5" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {onPip && (
            <ControlButton onClick={onPip} label="Picture in Picture">
              <PictureInPicture2 className="h-4 w-4" />
            </ControlButton>
          )}
          <ControlButton className="max-sm:hidden" onClick={onFullscreen} label="Fullscreen">
            <Maximize2 className="h-4 w-4" />
          </ControlButton>
        </div>
      </div>

      {mounted && createPortal(
        <AnimatePresence>
          {mobileToolsOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-[100] bg-black/45 sm:hidden"
              onClick={() => setMobileToolsOpen(false)}
            >
              <motion.div
                initial={{ y: 18, scale: 0.98 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 18, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                onClick={stop}
                onDoubleClick={stop}
                className="fixed inset-x-3 bottom-3 max-h-[min(78svh,34rem)] overflow-y-auto overscroll-contain rounded-xl border border-white/10 bg-black/95 p-3 text-white shadow-2xl backdrop-blur-2xl"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/50">Player tools</div>
                  <button
                    type="button"
                    onClick={() => setMobileToolsOpen(false)}
                    className="grid h-7 w-7 place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
                    aria-label="Close player tools"
                  >
                    ×
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MobileToolButton active={subsOn} onClick={() => runMobileAction(onToggleSubs)} icon={<Captions className="h-4 w-4" />} label="Captions" />
                  <MobileToolButton active={summaryOpen} onClick={() => runMobileAction(onToggleSummary)} icon={<FileText className="h-4 w-4" />} label="Summary" />
                  {onToggleChat && (
                    <MobileToolButton active={chatOpen} onClick={() => runMobileAction(onToggleChat)} icon={<MessageSquare className="h-4 w-4" />} label="AI chat" />
                  )}
                  {onOpenAiSettings && (
                    <MobileToolButton
                      active={customAiOn}
                      onClick={() => runMobileAction(onOpenAiSettings)}
                      icon={<Sparkles className="h-4 w-4" />}
                      label={customAiOn ? "Custom AI on" : "AI settings"}
                    />
                  )}
                  {onPip && (
                    <MobileToolButton onClick={() => runMobileAction(onPip)} icon={<PictureInPicture2 className="h-4 w-4" />} label="Picture in Picture" />
                  )}
                  <MobileToolButton onClick={() => runMobileAction(onFullscreen)} icon={<Maximize2 className="h-4 w-4" />} label="Fullscreen" />
                </div>

                <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.04] p-2">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white/90">Caption style</div>
                      <div className="text-[10px] text-white/45">Size, position, translation display</div>
                    </div>
                    <SubtitleSettings
                      style={subtitleStyle}
                      onChange={onSubtitleStyleChange}
                      open={ccStyleOpen}
                      onOpenChange={onCcStyleOpenChange}
                      subtitleMode={subtitleMode}
                      onSubtitleModeChange={onSubtitleModeChange}
                    />
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.04] p-2">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-white/90">Quality</span>
                    <span className="font-mono text-white/50">{quality}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {["Auto", "1080p", "720p", "480p"].map((q) => (
                      <button
                        type="button"
                        key={q}
                        onClick={() => runMobileAction(() => onQuality(q), false)}
                        className={`rounded-md px-2 py-2 text-xs transition ${
                          quality === q ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  );
}

function formatPct(p: number, totalSec: number) {
  const total = totalSec > 0 ? totalSec : 0;
  const t = Math.max(0, Math.min(total, (p / 100) * total));
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ControlButton({
  children,
  onClick,
  active,
  label,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      title={label}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-md transition sm:h-9 sm:w-9 ${className} ${
        active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
    </motion.button>
  );
}

function MobileToolButton({
  icon,
  label,
  onClick,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className={`flex min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
        active
          ? "border-white/30 bg-white/15 text-white"
          : "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-white/10">{icon}</span>
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}
