import { AnimatePresence, motion } from "framer-motion";
import {
  Play,
  Pause,
  Volume2,
  Settings2,
  Captions,
  FileText,
  MessageSquare,
  Maximize2,
} from "lucide-react";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export type Highlight = { pct: number; label: string; time: string };

export function PlayerControls({
  playing,
  onTogglePlay,
  progress,
  onSeekPct,
  volume,
  onVolume,
  currentTime,
  duration,
  highlights,
  quality,
  onQuality,
  onToggleSubs,
  subsOn,
  onToggleSummary,
  onToggleChat,
  onFullscreen,
}: {
  playing: boolean;
  onTogglePlay: () => void;
  progress: number;
  onSeekPct: (p: number) => void;
  volume: number;
  onVolume: (v: number) => void;
  currentTime: string;
  duration: string;
  highlights: Highlight[];
  quality: string;
  onQuality: (q: string) => void;
  onToggleSubs: () => void;
  subsOn: boolean;
  onToggleSummary: () => void;
  onToggleChat: () => void;
  onFullscreen: () => void;
}) {
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-3 pt-10 md:px-5">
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
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>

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
                  <span className="block h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_10px_2px_rgba(255,255,255,0.7)] ring-2 ring-black/60 transition-transform hover:scale-125" />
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
              className="pointer-events-none absolute -top-1 h-3 w-0.5 -translate-x-1/2 rounded-full bg-white/70"
              style={{ left: `${hoverPct}%` }}
            />
          )}
        </div>
      </TooltipProvider>

      {/* Buttons row */}
      <div className="mt-2 flex items-center gap-1.5 text-white md:gap-2">
        <ControlButton onClick={onTogglePlay} label={playing ? "Pause" : "Play"}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={playing ? "pause" : "play"}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="grid place-items-center"
            >
              {playing ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="ml-0.5 h-4 w-4" fill="currentColor" />}
            </motion.span>
          </AnimatePresence>
        </ControlButton>

        <div className="group flex items-center gap-2">
          <ControlButton label="Volume">
            <Volume2 className="h-4 w-4" />
          </ControlButton>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            className="volume-slider hidden h-1 w-0 cursor-pointer appearance-none rounded-full bg-white/20 transition-all group-hover:w-20 md:block"
          />
        </div>

        <div className="ml-1 select-none font-mono text-xs text-white/80">
          {currentTime} <span className="text-white/40">/</span> {duration}
        </div>

        <div className="ml-auto flex items-center gap-1.5 md:gap-2">
          <ControlButton
            active={subsOn}
            onClick={onToggleSubs}
            label="Captions"
          >
            <Captions className="h-4 w-4" />
          </ControlButton>
          <ControlButton onClick={onToggleSummary} label="Summary">
            <FileText className="h-4 w-4" />
          </ControlButton>
          <ControlButton onClick={onToggleChat} label="AI Chat">
            <MessageSquare className="h-4 w-4" />
          </ControlButton>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="grid h-9 w-9 place-items-center rounded-md text-white/80 transition hover:bg-white/10 hover:text-white">
                <Settings2 className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="border-white/10 bg-black/90 text-white backdrop-blur-xl"
            >
              <DropdownMenuLabel className="text-xs text-white/40">Quality</DropdownMenuLabel>
              {["Auto", "1080p", "720p", "480p"].map((q) => (
                <DropdownMenuItem
                  key={q}
                  onClick={() => onQuality(q)}
                  className={`${quality === q ? "text-white" : "text-white/70"}`}
                >
                  {q}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <ControlButton onClick={onFullscreen} label="Fullscreen">
            <Maximize2 className="h-4 w-4" />
          </ControlButton>
        </div>
      </div>
    </div>
  );
}

function ControlButton({
  children,
  onClick,
  active,
  label,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  label: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      aria-label={label}
      className={`grid h-9 w-9 place-items-center rounded-md transition ${
        active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
    </motion.button>
  );
}
