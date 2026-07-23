import { Type } from "lucide-react";
import { motion } from "framer-motion";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LANG_OPTIONS,
  type SubtitleLang,
  type SubtitleStyle,
  type SubtitlePosition,
  type SubtitleTheme,
  THEME_COLORS,
} from "./subtitleStyle";

const POSITIONS: { value: SubtitlePosition; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "middle", label: "Middle" },
  { value: "bottom", label: "Bottom" },
];

export function SubtitleSettings({
  style,
  onChange,
  open,
  onOpenChange,
  subtitleMode,
  onSubtitleModeChange,
}: {
  style: SubtitleStyle;
  onChange: (s: SubtitleStyle) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  subtitleMode: "single" | "double";
  onSubtitleModeChange: (mode: "single" | "double") => void;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="Caption style"
          title="Caption style"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white/80 transition hover:bg-white/10 hover:text-white data-[state=open]:bg-white/15 data-[state=open]:text-white sm:h-9 sm:w-9"
        >
          <Type className="h-4 w-4" />
        </motion.button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        className="z-[120] w-[min(18rem,calc(100vw-1.5rem))] max-h-[min(76svh,32rem)] overflow-y-auto overscroll-contain border-white/10 bg-black/90 p-4 text-white backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/50">
          Caption style
        </div>
        <div className="mb-2 text-[10px] uppercase tracking-wider text-white/40">Display</div>
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-md bg-white/5 p-1">
          {(
            [
              { value: "single", label: "Translation only" },
              { value: "double", label: "Both languages" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.value}
              onClick={() => onSubtitleModeChange(mode.value)}
              className={`rounded px-2 py-1.5 text-xs transition ${
                subtitleMode === mode.value ? "bg-white text-black" : "text-white/60 hover:text-white"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <SubtitleStyleControls style={style} onChange={onChange} />
      </PopoverContent>
    </Popover>
  );
}

export function SubtitleStyleControls({
  style,
  onChange,
}: {
  style: SubtitleStyle;
  onChange: (s: SubtitleStyle) => void;
}) {
  const set = <K extends keyof SubtitleStyle>(k: K, v: SubtitleStyle[K]) =>
    onChange({ ...style, [k]: v });

  return (
    <div>
      <Row label="Font size" value={`${style.fontSize}px`}>
        <Slider
          min={12}
          max={28}
          step={1}
          value={[style.fontSize]}
          onValueChange={(v) => set("fontSize", v[0])}
        />
      </Row>

      <Row label="Background" value={`${style.bgOpacity}%`}>
        <Slider
          min={0}
          max={100}
          step={5}
          value={[style.bgOpacity]}
          onValueChange={(v) => set("bgOpacity", v[0])}
        />
      </Row>

      <Row
        label="Delay"
        value={`${(style.delayMs / 1000).toFixed(1)}s`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => set("delayMs", 0)}
            className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-white/70 hover:bg-white/10"
            aria-label="Reset delay"
          >
            Reset
          </button>
          <Slider
            min={-10000}
            max={10000}
            step={100}
            value={[style.delayMs]}
            onValueChange={(v) => set("delayMs", v[0])}
          />
        </div>
      </Row>


      <div className="mb-4">
        <div className="mb-1.5 text-xs text-white/60">Theme</div>
        <div className="grid grid-cols-2 gap-1.5">
          {(Object.keys(THEME_COLORS) as SubtitleTheme[]).map((t) => {
            const c = THEME_COLORS[t];
            const active = style.theme === t;
            return (
              <button
                key={t}
                onClick={() => set("theme", t)}
                className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs transition ${
                  active
                    ? "border-white/40 bg-white/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-white/75 hover:bg-white/[0.06]"
                }`}
              >
                <span>{c.label}</span>
                <span className="flex gap-1">
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-black/40"
                    style={{ background: c.primary }}
                  />
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-black/40"
                    style={{ background: c.secondary }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-xs text-white/60">Safe-area position</div>
        <div className="grid grid-cols-3 gap-1.5">
          {POSITIONS.map((p) => {
            const active = style.position === p.value;
            return (
              <button
                key={p.value}
                onClick={() => set("position", p.value)}
                className={`flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-[11px] transition ${
                  active
                    ? "border-white/40 bg-white/10 text-white"
                    : "border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.06]"
                }`}
              >
                <PositionGlyph position={p.value} />
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 text-xs text-white/60">Translation language</div>
        <Select
          value={style.secondaryLang}
          onValueChange={(v) => set("secondaryLang", v as SubtitleLang)}
        >
          <SelectTrigger className="h-9 border-white/10 bg-white/[0.04] text-xs text-white hover:bg-white/[0.08]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72 border-white/10 bg-black/90 text-white backdrop-blur-xl">
            {LANG_OPTIONS.map((l) => (
              <SelectItem key={l.code} value={l.code} className="text-xs">
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-md border border-white/10 bg-white/[0.03] px-3 py-2">
        <div>
          <div className="text-xs font-medium text-white">Background blur</div>
          <div className="text-[10px] text-white/50">Frosted glass behind captions</div>
        </div>
        <Switch
          checked={style.bgBlur}
          onCheckedChange={(v) => set("bgBlur", v)}
        />
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-white/60">{label}</span>
        <span className="font-mono text-white/80">{value}</span>
      </div>
      {children}
    </div>
  );
}

function PositionGlyph({ position }: { position: SubtitlePosition }) {
  const barY = position === "top" ? "3" : position === "middle" ? "9" : "15";
  return (
    <svg width="26" height="20" viewBox="0 0 26 20" fill="none">
      <rect x="1" y="1" width="24" height="18" rx="3" className="stroke-white/30" strokeWidth="1" />
      <rect x="5" y={barY} width="16" height="2" rx="1" className="fill-white/80" />
    </svg>
  );
}
