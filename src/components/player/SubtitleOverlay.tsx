import { AnimatePresence, motion } from "framer-motion";
import type { SubtitleStyle } from "./subtitleStyle";
import { THEME_COLORS } from "./subtitleStyle";

const POSITION_CLASSES: Record<SubtitleStyle["position"], string> = {
  top: "top-6 md:top-10",
  middle: "top-1/2 -translate-y-1/2",
  bottom: "bottom-24 md:bottom-28",
};

export function SubtitleOverlay({
  primary,
  secondary,
  visible,
  style,
}: {
  primary: string;
  secondary?: string;
  visible: boolean;
  style: SubtitleStyle;
}) {
  const theme = THEME_COLORS[style.theme];
  const bg = `rgba(0,0,0,${style.bgOpacity / 100})`;
  const pad =
    style.fontSize >= 22 ? "px-4 py-2" : style.fontSize >= 18 ? "px-3.5 py-1.5" : "px-3 py-1.5";
  const blurClass = style.bgBlur ? "backdrop-blur-md" : "";

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={primary}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35 }}
          className={`pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center gap-1.5 px-6 text-center ${POSITION_CLASSES[style.position]}`}
        >
          <span
            className={`rounded-lg font-medium shadow-[0_4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md ${pad}`}
            style={{
              background: bg,
              color: theme.primary,
              fontSize: `${style.fontSize}px`,
              lineHeight: 1.25,
              textShadow: "0 2px 8px rgba(0,0,0,0.85)",
            }}
          >
            {primary}
          </span>
          {secondary && (
            <span
              className={`rounded-lg font-medium shadow-[0_4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md ${pad}`}
              style={{
                background: bg,
                color: theme.secondary,
                fontSize: `${Math.max(12, style.fontSize - 1)}px`,
                lineHeight: 1.25,
                textShadow: "0 2px 8px rgba(0,0,0,0.85)",
              }}
            >
              {secondary}
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
