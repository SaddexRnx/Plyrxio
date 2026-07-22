import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, X, Send, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { chatWithVideo } from "@/lib/videoAi.functions";
import type { Cue } from "@/lib/captions";
import { loadChat, saveChat } from "@/lib/videoAiCache";
import { runChat } from "@/lib/aiClient";

type Msg = { role: "user" | "assistant"; text: string; seekSeconds?: number | null };

function fmtSec(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function friendlyAiMessage(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  if (/payment required|402|credits?/i.test(msg)) {
    return "Built-in AI is unavailable. Open the ✨ AI settings inside the player and add your own API key (e.g. free OpenRouter) to continue.";
  }
  if (/too many requests|429|rate.?limit/i.test(msg)) {
    return "AI is rate limited right now. Please wait a moment, then try again.";
  }
  return msg || "AI chat failed. Please try again.";
}

export function ChatOverlay({
  onSeekSeconds,
  open,
  onOpenChange,
  transcript,
  title,
  videoKey,
}: {
  onSeekSeconds: (s: number) => void;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  transcript: Cue[];
  title?: string;
  videoKey: string;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setOpen = (v: boolean) => {
    if (!isControlled) setInternalOpen(v);
    onOpenChange?.(v);
  };

  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const chatFn = useServerFn(chatWithVideo);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load persisted conversation whenever we switch to a new video/transcript.
  useEffect(() => {
    setMessages(loadChat(videoKey));
  }, [videoKey]);

  // Persist on every change (skip until we know which key we're storing under).
  useEffect(() => {
    if (!videoKey) return;
    saveChat(videoKey, messages);
  }, [videoKey, messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const hasTranscript = transcript.length > 0;

  const clearConversation = () => {
    setMessages([]);
    saveChat(videoKey, []);
  };


  const send = async () => {
    const text = msg.trim();
    if (!text || busy) return;
    if (!hasTranscript) {
      toast.error("No transcript loaded", {
        description: "Generate or extract captions first — the chat needs a transcript for context.",
      });
      return;
    }
    setMsg("");
    const history = messages.map((m) => ({ role: m.role, text: m.text }));
    const nextMessages: Msg[] = [...messages, { role: "user", text }];
    setMessages(nextMessages);
    setBusy(true);
    try {
      const res = await runChat(chatFn, {
        title,
        cues: transcript.map((c) => ({ start: c.start, end: c.end, text: c.text })),
        history,
        question: text,
      });
      if ("error" in res && res.error) {
        toast.error("AI chat unavailable", { description: res.reply });
      }
      setMessages((m) => [
        ...m,
        { role: "assistant", text: res.reply || "(no response)", seekSeconds: res.seekSeconds },
      ]);
    } catch (err) {
      const msg = friendlyAiMessage(err);
      toast.error("AI chat failed", { description: msg });
      setMessages((m) => [...m, { role: "assistant", text: `Sorry — ${msg}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            key="bubble"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            whileHover={{ scale: 1.06 }}
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            data-player-overlay
            className="absolute bottom-24 right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-white text-black shadow-[0_10px_40px_rgba(255,255,255,0.25)] md:bottom-28 md:right-6"
            aria-label="Talk to video"
          >
            <MessageSquare className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            data-player-overlay
            className="absolute bottom-24 right-4 z-30 flex h-[440px] w-[360px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-black/80 backdrop-blur-2xl md:bottom-28 md:right-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-white shadow-[0_0_8px_white]" />
                <span className="text-sm font-semibold text-white">Talk to Video</span>
                {!hasTranscript && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-white/60">
                    no transcript
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    onClick={clearConversation}
                    title="Clear conversation"
                    className="grid h-7 w-7 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  className="grid h-7 w-7 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-white/60">
                  {hasTranscript ? (
                    <>
                      Ask anything about this video — it uses the loaded transcript ({transcript.length} lines) as
                      context. Try: <em>"What are the key takeaways?"</em>
                    </>
                  ) : (
                    <>Load captions first (auto-generate, extract, or built-in) to enable AI chat.</>
                  )}
                </div>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "bg-white text-black"
                        : "border border-white/10 bg-white/5 text-white/90"
                    }`}
                  >
                    <div className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-p:leading-snug">
                      <ReactMarkdown>{m.text}</ReactMarkdown>
                    </div>
                    {m.seekSeconds != null && (
                      <button
                        onClick={() => onSeekSeconds(m.seekSeconds!)}
                        className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        Jump to {fmtSec(m.seekSeconds)} →
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
                    <Loader2 className="h-3 w-3 animate-spin" /> Thinking…
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <input
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={hasTranscript ? "Ask this video anything…" : "Load captions to enable chat"}
                  disabled={!hasTranscript || busy}
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 outline-none disabled:opacity-60"
                />
                <button
                  onClick={() => void send()}
                  disabled={!hasTranscript || busy || !msg.trim()}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white text-black transition hover:bg-white/90 disabled:opacity-40"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
