import { AnimatePresence, motion } from "framer-motion";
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
} from "lucide-react";
import { useState } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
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
  qualities = [],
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
  /** Versions of this video that really exist. The menu hides when there is one. */
  qualities?: string[];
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
  // The phone and desktop rows both hold this menu. Two open copies close each
  // other, so only the visible row gets one.
  const wide = useMediaQuery("(min-width: 640px)");
  const [hoverPct, setHoverPct] = useState<number | null>(null);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      onClick={stop}
      onPointerDown={stop}
      onDoubleClick={stop}
      className="relative z-30 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-2 pb-2 pt-10 sm:px-4 sm:pb-3 md:px-5"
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
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 text-white sm:flex sm:gap-1.5 md:gap-2">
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
                {playing ? (
                  <Pause className="h-4 w-4" fill="currentColor" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
                )}
              </motion.span>
            </AnimatePresence>
          </ControlButton>

          <div className="group flex shrink-0 items-center gap-1 sm:gap-2">
            <ControlButton onClick={onToggleMute} label={muted ? "Unmute" : "Mute"}>
              {muted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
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

        <div className="col-span-2 grid grid-cols-6 gap-1 sm:hidden">
          <ControlButton active={subsOn} onClick={onToggleSubs} label="Captions">
            <Captions className="h-4 w-4" />
          </ControlButton>
          {wide ? (
            <span />
          ) : (
            <SubtitleSettings
              style={subtitleStyle}
              onChange={onSubtitleStyleChange}
              open={ccStyleOpen}
              onOpenChange={onCcStyleOpenChange}
              subtitleMode={subtitleMode}
              onSubtitleModeChange={onSubtitleModeChange}
            />
          )}
          <ControlButton active={summaryOpen} onClick={onToggleSummary} label="Summary">
            <FileText className="h-4 w-4" />
          </ControlButton>
          {onToggleChat ? (
            <ControlButton active={chatOpen} onClick={onToggleChat} label="AI Chat">
              <MessageSquare className="h-4 w-4" />
            </ControlButton>
          ) : (
            <span />
          )}
          {onOpenAiSettings ? (
            <ControlButton
              active={customAiOn}
              onClick={onOpenAiSettings}
              label={customAiOn ? "AI provider custom on" : "AI provider"}
            >
              <Sparkles className="h-4 w-4" />
            </ControlButton>
          ) : (
            <span />
          )}
          {onPip ? (
            <ControlButton onClick={onPip} label="Picture in Picture">
              <PictureInPicture2 className="h-4 w-4" />
            </ControlButton>
          ) : (
            <span />
          )}
        </div>

        <div className="col-span-2 mt-1 hidden min-w-0 items-center gap-0.5 overflow-x-auto overscroll-contain no-scrollbar pr-1 sm:col-span-1 sm:mt-0 sm:ml-auto sm:flex sm:gap-1.5 md:gap-2 [&>*]:shrink-0">
          <ControlButton active={subsOn} onClick={onToggleSubs} label="Captions">
            <Captions className="h-4 w-4" />
          </ControlButton>
          {wide && (
            <SubtitleSettings
              style={subtitleStyle}
              onChange={onSubtitleStyleChange}
              open={ccStyleOpen}
              onOpenChange={onCcStyleOpenChange}
              subtitleMode={subtitleMode}
              onSubtitleModeChange={onSubtitleModeChange}
            />
          )}
          <ControlButton active={summaryOpen} onClick={onToggleSummary} label="Summary">
            <FileText className="h-4 w-4" />
          </ControlButton>
          <ControlButton
            className="max-sm:hidden"
            active={chatOpen}
            onClick={onToggleChat}
            label="AI Chat"
          >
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

          {qualities.length > 1 && (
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
                {["Auto", ...qualities].map((q) => (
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
          )}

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
