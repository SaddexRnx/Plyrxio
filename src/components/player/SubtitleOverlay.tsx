import { AnimatePresence, motion } from "framer-motion";

export function SubtitleOverlay({
  en,
  es,
  visible,
}: {
  en: string;
  es: string;
  visible: boolean;
}) {
  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={en}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35 }}
          className="pointer-events-none absolute inset-x-0 bottom-24 z-10 flex flex-col items-center gap-1.5 px-6 text-center"
        >
          <span
            className="rounded-lg bg-black/60 px-3 py-1.5 text-sm font-medium text-white shadow-[0_4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md md:text-base"
            style={{ textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}
          >
            {en}
          </span>
          <span
            className="rounded-lg bg-black/60 px-3 py-1.5 text-sm font-medium text-[oklch(0.85_0.14_210)] shadow-[0_4px_20px_rgba(0,0,0,0.6)] backdrop-blur-md md:text-base"
            style={{ textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}
          >
            {es}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
