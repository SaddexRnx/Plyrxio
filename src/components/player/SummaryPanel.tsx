import { AnimatePresence, motion } from "framer-motion";
import { X, FileText, Download, Loader2, RefreshCw, AlignLeft, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Cue } from "@/lib/captions";
import type { SpeakerData } from "@/lib/videoAiCache";

export type Chapter = { seconds: number; label: string };
export type SummaryData = {
  tldr: string;
  chapters: Chapter[];
  actionItems: string[];
};

function fmtSec(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SummaryPanel({
  open,
  onClose,
  onSeekSeconds,
  summary,
  loading,
  loadingStartedAt = 0,
  error,
  speakers,
  speakersLoading = false,
  onRegenerate,
  transcript,
  hasTranscript,
}: {
  open: boolean;
  onClose: () => void;
  onSeekSeconds: (s: number) => void;
  summary: SummaryData | null;
  loading: boolean;
  loadingStartedAt?: number;
  error?: string | null;
  speakers?: SpeakerData | null;
  speakersLoading?: boolean;
  onRegenerate: () => void;
  transcript: Cue[];
  hasTranscript: boolean;
}) {
  const isMobile = useIsMobile();
  const [tab, setTab] = useState<"summary" | "transcript">("summary");
  // Ticking readout while the summary is being generated.
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    if (!loading) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [loading]);
  const elapsedSec =
    loading && loadingStartedAt ? Math.max(0, Math.round((nowTick - loadingStartedAt) / 1000)) : 0;

  const mobileMotion = {
    initial: { y: "100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "100%", opacity: 0 },
  };
  const desktopMotion = {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "100%", opacity: 0 },
  };
  const m = isMobile ? mobileMotion : desktopMotion;

  const transcriptText = useMemo(
    () => transcript.map((c) => `[${fmtSec(c.start)}] ${c.text}`).join("\n"),
    [transcript],
  );

  const copyTranscript = () => {
    if (!transcriptText) return;
    void navigator.clipboard?.writeText(transcriptText);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 z-20 bg-black/40 md:hidden"
          />
          <motion.aside
            initial={m.initial}
            animate={m.animate}
            exit={m.exit}
            transition={{ type: "spring", stiffness: 240, damping: 30 }}
            data-player-overlay
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-0 right-0 z-30 flex max-h-[85%] w-full flex-col rounded-t-2xl border border-white/10 bg-black/70 backdrop-blur-2xl md:top-0 md:h-full md:max-h-none md:w-96 md:rounded-none md:border-0 md:border-l"
          >
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/20 md:hidden" />
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-white/80" />
                <h3 className="text-sm font-semibold text-white">AI Summary</h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={onRegenerate}
                  disabled={!hasTranscript || loading}
                  title="Regenerate"
                  className="grid h-8 w-8 place-items-center rounded-md text-white/60 hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={onClose}
                  className="grid h-8 w-8 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex gap-1 border-b border-white/10 px-3 pt-2">
              {(["summary", "transcript"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-t-md px-3 py-2 text-xs font-medium transition ${
                    tab === t ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80"
                  }`}
                >
                  {t === "summary"
                    ? "Summary"
                    : `Transcript${transcript.length ? ` (${transcript.length})` : ""}`}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {tab === "summary" && (
                <div className="space-y-5">
                  {!hasTranscript && !loading && (
                    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-xs text-white/60">
                      Load a video and generate captions (AI or extracted) to unlock an AI summary
                      of the actual content.
                    </div>
                  )}
                  {error && (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
                      {error}
                    </div>
                  )}

                  <section>
                    <div className="flex items-center justify-between text-xs uppercase tracking-wider text-white/40">
                      <span>TL;DR</span>
                      {loading && elapsedSec > 0 && (
                        <span className="normal-case tracking-normal text-white/50 tabular-nums">
                          {elapsedSec}s elapsed…
                        </span>
                      )}
                    </div>
                    {loading ? (
                      <div className="mt-2 space-y-2">
                        <div className="h-3 w-full animate-pulse rounded bg-white/10" />
                        <div className="h-3 w-11/12 animate-pulse rounded bg-white/10" />
                        <div className="h-3 w-8/12 animate-pulse rounded bg-white/10" />
                      </div>
                    ) : summary?.tldr ? (
                      <p className="mt-2 text-sm leading-relaxed text-white/85">{summary.tldr}</p>
                    ) : (
                      <p className="mt-2 text-sm text-white/40">
                        {hasTranscript ? "No summary yet." : "—"}
                      </p>
                    )}
                  </section>

                  <section>
                    <div className="text-xs uppercase tracking-wider text-white/40">
                      Key chapters
                    </div>
                    {loading ? (
                      <div className="mt-2 space-y-2">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="h-6 w-full animate-pulse rounded bg-white/10" />
                        ))}
                      </div>
                    ) : summary?.chapters.length ? (
                      <ul className="mt-2 space-y-1">
                        {summary.chapters.map((c, i) => (
                          <li key={`${c.seconds}-${i}`}>
                            <button
                              onClick={() => onSeekSeconds(c.seconds)}
                              className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-white/5"
                            >
                              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white/80">
                                {fmtSec(c.seconds)}
                              </span>
                              <span className="text-sm text-white/85 group-hover:text-white">
                                {c.label}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-white/40">
                        {hasTranscript ? "No chapters detected." : "—"}
                      </p>
                    )}
                  </section>

                  <section>
                    <div className="text-xs uppercase tracking-wider text-white/40">
                      Action items
                    </div>
                    {loading ? (
                      <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-white/10" />
                    ) : summary?.actionItems.length ? (
                      <ul className="mt-2 space-y-2">
                        {summary.actionItems.map((a, i) => (
                          <li key={i} className="flex items-start gap-3 rounded-lg p-1.5">
                            <Checkbox id={`a-${i}`} className="mt-0.5 border-white/30" />
                            <label
                              htmlFor={`a-${i}`}
                              className="text-sm leading-snug text-white/85"
                            >
                              {a}
                            </label>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-sm text-white/40">—</p>
                    )}
                  </section>
                </div>
              )}

              {tab === "transcript" && (
                <div>
                  {transcript.length === 0 ? (
                    <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-xs text-white/60">
                      No transcript loaded yet. Generate AI captions from the top-right captions
                      menu, or extract from a YouTube URL.
                    </div>
                  ) : (
                    <>
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/40">
                          <AlignLeft className="h-3 w-3" /> {transcript.length} lines
                          {speakers && speakers.speakerCount > 1 && (
                            <span className="ml-1 inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 normal-case tracking-normal text-white/80">
                              <Users className="h-3 w-3" /> {speakers.speakerCount} speakers
                            </span>
                          )}
                          {speakersLoading && (
                            <span className="ml-1 inline-flex items-center gap-1 text-white/50 normal-case tracking-normal">
                              <Loader2 className="h-3 w-3 animate-spin" /> detecting speakers…
                            </span>
                          )}
                        </div>
                        <button
                          onClick={copyTranscript}
                          className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/80 hover:bg-white/10"
                        >
                          Copy all
                        </button>
                      </div>
                      <ol className="space-y-1">
                        {transcript.map((c, i) => {
                          const spkIdx = speakers?.assignments[i];
                          const prevSpkIdx = i > 0 ? speakers?.assignments[i - 1] : undefined;
                          const spkChanged = speakers && spkIdx !== prevSpkIdx;
                          const spkLabel =
                            speakers && spkIdx != null
                              ? (speakers.labels[spkIdx] ?? `Speaker ${spkIdx + 1}`)
                              : null;
                          return (
                            <li key={i}>
                              {spkChanged && spkLabel && (
                                <div className="mt-2 mb-0.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                                  {spkLabel}
                                </div>
                              )}
                              <button
                                onClick={() => onSeekSeconds(c.start)}
                                className="group flex w-full items-start gap-3 rounded-md px-2 py-1.5 text-left transition hover:bg-white/5"
                              >
                                <span className="mt-0.5 shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                                  {fmtSec(c.start)}
                                </span>
                                <span className="text-sm leading-snug text-white/85 group-hover:text-white">
                                  {c.text}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-4">
              <Button
                onClick={() => {
                  if (!summary) return;
                  const blob = new Blob(
                    [
                      `TL;DR\n${summary.tldr}\n\nCHAPTERS\n${summary.chapters
                        .map((c) => `${fmtSec(c.seconds)}  ${c.label}`)
                        .join(
                          "\n",
                        )}\n\nACTION ITEMS\n${summary.actionItems.map((a) => `- ${a}`).join("\n")}`,
                    ],
                    { type: "text/plain" },
                  );
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "summary.txt";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                disabled={!summary}
                className="w-full bg-white text-black hover:bg-white/90 disabled:opacity-40"
              >
                <Download className="mr-2 h-4 w-4" /> Export summary
              </Button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
