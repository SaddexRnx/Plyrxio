import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, X, Send, Mic } from "lucide-react";
import { useState } from "react";

export function ChatOverlay({
  onSeek,
  open,
  onOpenChange,
}: {
  onSeek: (t: string) => void;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setOpen = (v: boolean) => {
    if (!isControlled) setInternalOpen(v);
    onOpenChange?.(v);
  };
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState("");
  const [messages, setMessages] = useState<
    { role: "user" | "ai"; text: string; seek?: string }[]
  >([
    {
      role: "ai",
      text: "The speaker discusses the Q3 budget at 14:22. Jump to timestamp?",
      seek: "14:22",
    },
  ]);

  const send = () => {
    if (!msg.trim()) return;
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setMsg("");
    setTimeout(() => {
      setMessages((m) => [
        ...m,
        {
          role: "ai",
          text: "I found a matching moment at 27:04 — the roadmap section covers that.",
          seek: "27:04",
        },
      ]);
    }, 700);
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
            onClick={(e) => { e.stopPropagation(); setOpen(true); }}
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
            className="absolute bottom-24 right-4 z-30 flex h-[400px] w-[340px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-black/80 backdrop-blur-2xl md:bottom-28 md:right-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-white shadow-[0_0_8px_white]" />
                <span className="text-sm font-semibold text-white">Talk to Video</span>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="grid h-7 w-7 place-items-center rounded-md text-white/50 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                      m.role === "user"
                        ? "bg-white text-black"
                        : "border border-white/10 bg-white/5 text-white/90"
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.seek && (
                      <button
                        onClick={() => onSeek(m.seek!)}
                        className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                      >
                        Jump to {m.seek} →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <button
                  onMouseDown={() => setListening(true)}
                  onMouseUp={() => setListening(false)}
                  onMouseLeave={() => setListening(false)}
                  className={`relative grid h-8 w-8 place-items-center rounded-full transition ${
                    listening ? "bg-white text-black" : "bg-white/10 text-white/80"
                  }`}
                  aria-label="Hold to speak"
                >
                  {listening && (
                    <>
                      <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
                      <span className="absolute -inset-2 animate-pulse rounded-full bg-white/10 blur-md" />
                    </>
                  )}
                  <Mic className="relative h-4 w-4" />
                </button>
                <input
                  value={msg}
                  onChange={(e) => setMsg(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask this video anything…"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
                />
                <button
                  onClick={send}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white text-black transition hover:bg-white/90"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
