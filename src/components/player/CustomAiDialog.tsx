import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_CUSTOM_AI,
  FEATURE_LABELS,
  loadCustomAi,
  saveCustomAi,
  type AiFeature,
  type CustomAiConfig,
} from "@/lib/customAi";

type Preset = { label: string; baseUrl: string; model: string; hint?: string };

const PROVIDER_PRESETS: Preset[] = [
  {
    label: "OpenRouter (free tier)",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "google/gemini-2.0-flash-exp:free",
    hint: "sk-or-v1-…",
  },
  {
    label: "Groq (fast, free)",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    hint: "gsk_…",
  },
  {
    label: "Google AI Studio (Gemini free)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.0-flash",
    hint: "AIza…",
  },
  {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    hint: "sk-…",
  },
  {
    label: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    model: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
  },
];

const FEATURE_ORDER: AiFeature[] = ["summary", "chat", "translate", "speakers"];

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

  const setFeatureModel = (f: AiFeature, v: string) =>
    setCfg({ ...cfg, models: { ...cfg.models, [f]: v } });

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur"
      onClick={() => onOpenChange(false)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[oklch(0.15_0_0)] p-5 text-white shadow-2xl"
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
          Point Plyrxio at any OpenAI-compatible endpoint. Your key stays in this
          browser and is relayed same-origin so providers that block browser CORS
          still work. Pick a preset or enter anything.
        </p>

        <label className="mb-4 flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs">
          <span className="text-white/90">Enable custom AI</span>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
            className="h-4 w-4 accent-white"
          />
        </label>

        <Field label="Provider preset">
          <div className="flex flex-wrap gap-1">
            {PROVIDER_PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => setCfg({ ...cfg, baseUrl: p.baseUrl, model: p.model })}
                className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/70 transition hover:bg-white/15 hover:text-white"
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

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
            placeholder="sk-…"
            className={inputClass}
            autoComplete="off"
          />
        </Field>

        <Field label="Default model (used when a feature has no override)">
          <input
            value={cfg.model}
            onChange={(e) => setCfg({ ...cfg, model: e.target.value })}
            placeholder="gpt-4o-mini"
            className={inputClass}
          />
        </Field>

        <div className="mt-5 mb-2 text-[10px] font-medium uppercase tracking-wider text-white/40">
          Per-feature model overrides
        </div>
        <p className="mb-2 text-[11px] text-white/40">
          Leave blank to use the default. Enter any model id your provider supports.
        </p>
        <div className="space-y-2">
          {FEATURE_ORDER.map((f) => (
            <div key={f} className="flex items-center gap-2">
              <div className="w-32 shrink-0 text-[11px] text-white/70">
                {FEATURE_LABELS[f]}
              </div>
              <input
                value={cfg.models?.[f] ?? ""}
                onChange={(e) => setFeatureModel(f, e.target.value)}
                placeholder={cfg.model || "default"}
                className={inputClass}
              />
            </div>
          ))}
        </div>

        <p className="mt-4 text-[11px] text-white/40">
          Note: speech-to-text (transcription) always runs on Lovable AI — most
          OpenAI-compatible endpoints don't expose Whisper.
        </p>

        <div className="mt-5 flex items-center justify-between gap-2">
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
