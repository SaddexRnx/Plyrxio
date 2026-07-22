import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_CUSTOM_AI, loadCustomAi, saveCustomAi, type CustomAiConfig } from "@/lib/customAi";

export function CustomAiDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [cfg, setCfg] = useState<CustomAiConfig>(DEFAULT_CUSTOM_AI);

  useEffect(() => {
    if (open) setCfg(loadCustomAi());
  }, [open]);

  if (!open) return null;

  const save = () => {
    saveCustomAi(cfg);
    toast.success(
      cfg.enabled ? "Custom AI enabled" : "Custom AI saved (disabled)",
      { description: cfg.enabled ? `${cfg.model} @ ${cfg.baseUrl}` : "Using Lovable AI." },
    );
    onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur"
      onClick={() => onOpenChange(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[oklch(0.15_0_0)] p-5 text-white shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-white/70" />
            <h2 className="text-sm font-semibold">Bring your own AI</h2>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs text-white/50">
          Point Plyrxio at any OpenAI-compatible endpoint (OpenAI, Groq,
          OpenRouter, Together, …). Your key is saved only in this browser and
          relayed without being stored so providers that block browser CORS still work.
        </p>

        <label className="mb-3 flex items-center justify-between text-xs">
          <span className="text-white/80">Use my own AI</span>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
            className="h-4 w-4 accent-white"
          />
        </label>

        <Field label="Base URL">
          <input
            value={cfg.baseUrl}
            onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
            className={inputClass}
          />
        </Field>

        <Field label="API key">
          <input
            type="password"
            value={cfg.apiKey}
            onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })}
            placeholder="sk-..."
            className={inputClass}
            autoComplete="off"
          />
        </Field>

        <Field label="Model">
          <input
            value={cfg.model}
            onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
            placeholder="gpt-4o-mini"
            className={inputClass}
          />
          <div className="mt-1 flex flex-wrap gap-1">
            {["gpt-4o-mini", "openai/gpt-4o-mini", "google/gemini-2.0-flash-001", "meta-llama/llama-3.3-70b-instruct"].map(
              (m) => (
                <button
                  key={m}
                  onClick={() => setCfg({ ...cfg, model: m })}
                  className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/60 transition hover:bg-white/15 hover:text-white"
                >
                  {m}
                </button>
              ),
            )}
          </div>
        </Field>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              saveCustomAi(DEFAULT_CUSTOM_AI);
              setCfg(DEFAULT_CUSTOM_AI);
              toast.success("Reset — using Lovable AI");
            }}
            className="text-xs text-white/50 underline-offset-2 transition hover:text-white hover:underline"
          >
            Reset
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => onOpenChange(false)}
              className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={save}
              className="rounded-md bg-white px-3 py-1.5 text-xs font-medium text-black transition hover:bg-white/90"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <div className="mb-1 text-[10px] font-medium uppercase tracking-wider text-white/40">
        {label}
      </div>
      {children}
    </div>
  );
}
