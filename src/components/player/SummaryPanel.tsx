import { AnimatePresence, motion } from "framer-motion";
import { X, FileText, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

const chapters = [
  { t: "00:24", label: "Introduction & agenda" },
  { t: "03:12", label: "Q3 revenue breakdown" },
  { t: "14:22", label: "Budget & operating margin" },
  { t: "27:04", label: "Product roadmap ahead" },
  { t: "38:41", label: "Analyst Q&A" },
];

const actions = [
  "Review the updated Q4 budget deck",
  "Send follow-up to institutional investors",
  "Publish translated highlights to Spanish audience",
];

export function SummaryPanel({
  open,
  onClose,
  onSeek,
}: {
  open: boolean;
  onClose: () => void;
  onSeek: (t: string) => void;
}) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 650);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 240, damping: 30 }}
          className="absolute right-0 top-0 z-30 flex h-full w-full flex-col border-l border-white/10 bg-black/70 backdrop-blur-2xl md:w-96"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-white/80" />
              <h3 className="text-sm font-semibold text-white">AI Summary</h3>
            </div>
            <button
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            <section>
              <div className="text-xs uppercase tracking-wider text-white/40">TL;DR</div>
              {loading ? (
                <div className="mt-2 space-y-2">
                  <div className="h-3 w-full animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-11/12 animate-pulse rounded bg-white/10" />
                  <div className="h-3 w-8/12 animate-pulse rounded bg-white/10" />
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-white/85">
                  Q3 revenue grew 24% YoY driven by enterprise adoption. Operating margins
                  expanded on efficient inference infrastructure. Guidance for Q4 remains
                  strong with a focus on international expansion.
                </p>
              )}
            </section>

            <section>
              <div className="text-xs uppercase tracking-wider text-white/40">Key chapters</div>
              <ul className="mt-2 space-y-1">
                {chapters.map((c) => (
                  <li key={c.t}>
                    <button
                      onClick={() => onSeek(c.t)}
                      className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-white/5"
                    >
                      <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white/80">
                        {c.t}
                      </span>
                      <span className="text-sm text-white/85 group-hover:text-white">
                        {c.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <div className="text-xs uppercase tracking-wider text-white/40">Action items</div>
              <ul className="mt-2 space-y-2">
                {actions.map((a, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-lg p-1.5">
                    <Checkbox id={`a-${i}`} className="mt-0.5 border-white/30" />
                    <label htmlFor={`a-${i}`} className="text-sm leading-snug text-white/85">
                      {a}
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="border-t border-white/10 p-4">
            <Button className="w-full bg-white text-black hover:bg-white/90">
              <Download className="mr-2 h-4 w-4" /> Export to Notion / PDF
            </Button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
