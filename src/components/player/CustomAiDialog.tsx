import { useEffect, useState } from "react";
import { Sparkles, X, Beaker, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_CUSTOM_AI,
  FEATURE_LABELS,
  OPENROUTER_FREE_MODELS,
  OPENROUTER_DEFAULTS,
  loadCustomAi,
  saveCustomAi,
  testCustomAi,
  type AiFeature,
  type CustomAiConfig,
} from "@/lib/customAi";

type Preset = { label: string; baseUrl: string; model: string; hint?: string };

const PROVIDER_PRESETS: Preset[] = [
  {
    label: "OpenRouter (free tier)",
    baseUrl: "https://openrouter.ai/api/v1",
    model: OPENROUTER_DEFAULTS.summary.primary,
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

const CONFIGURABLE_FEATURES: AiFeature[] = ["translate", "summary", "chat"];

export function CustomAiDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [cfg, setCfg] = useState<CustomAiConfig>(DEFAULT_CUSTOM_AI);
  const [testing, setTesting] = useState<AiFeature | null>(null);
  const [testResult, setTestResult] = useState<Partial<Record<AiFeature, { ok: boolean; msg: string }>>>({});

  useEffect(() => {
    if (open) { setCfg(loadCustomAi()); setTestResult({}); }
  }, [open]);

  if (!open) return null;

  const isOpenRouter = /openrouter\.ai/i.test(cfg.baseUrl);

  const save = () => {
    saveCustomAi(cfg);
    toast.success(
      cfg.enabled ? "Custom AI enabled" : "Custom AI saved (disabled)",
      { description: cfg.enabled ? `${cfg.model} @ ${cfg.baseUrl}` : "Using the built-in AI." },
    );
    onOpenChange(false);
  };

  const setPrimary = (f: AiFeature, v: string) =>
    setCfg({ ...cfg, models: { ...cfg.models, [f]: v } });
  const setBackup = (f: AiFeature, v: string) =>
    setCfg({ ...cfg, backupModels: { ...cfg.backupModels, [f]: v } });

  const runTest = async (f: AiFeature) => {
    if (!cfg.apiKey.trim()) {
      setTestResult((r) => ({ ...r, [f]: { ok: false, msg: "Add an API key first." } }));
      return;
    }
    setTesting(f);
    setTestResult((r) => ({ ...r, [f]: undefined as never }));
    const res = await testCustomAi({ ...cfg, enabled: true }, f);
    setTesting(null);
    if (res.ok) {
      setTestResult((r) => ({ ...r, [f]: { ok: true, msg: `${res.model} → ${(res.reply || "(empty)").slice(0, 80)}` } }));
    } else {
      setTestResult((r) => ({ ...r, [f]: { ok: false, msg: res.error } }));
    }
  };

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

        <div className="mt-5 mb-2 flex items-center justify-between">
          <div className="text-[10px] font-medium uppercase tracking-wider text-white/40">
            Per-feature models {isOpenRouter && <span className="text-white/30">· OpenRouter free tier</span>}
          </div>
        </div>
        <p className="mb-3 text-[11px] text-white/40">
          Pick a primary and a backup. If the primary rate-limits or fails, the
          player automatically retries then switches to the backup.
        </p>

        <div className="space-y-3">
          {CONFIGURABLE_FEATURES.map((f) => {
            const r = testResult[f];
            return (
            <div key={f} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-[11px] font-medium text-white/80">{FEATURE_LABELS[f]}</div>
                <button
                  onClick={() => runTest(f)}
                  disabled={testing !== null}
                  className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] transition disabled:opacity-50 ${
                    r?.ok === true
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/20"
                      : r?.ok === false
                        ? "border-red-400/40 bg-red-400/10 text-red-200 hover:bg-red-400/20"
                        : "border-white/10 bg-white/5 text-white/70 hover:bg-white/15 hover:text-white"
                  }`}
                >
                  {testing === f ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Beaker className="h-3 w-3" />
                  )}
                  {r?.ok === true ? "Passed" : r?.ok === false ? "Failed" : "Test AI"}
                </button>
              </div>
              {r && (
                <div
                  className={`mb-2 rounded border px-2 py-1 text-[10px] leading-snug ${
                    r.ok
                      ? "border-emerald-400/30 bg-emerald-400/5 text-emerald-100/90"
                      : "border-red-400/30 bg-red-400/5 text-red-100/90"
                  }`}
                >
                  {r.msg}
                </div>
              )}
              <ModelPicker
                label="Primary"
                value={cfg.models?.[f] ?? ""}
                onChange={(v) => setPrimary(f, v)}
                feature={f}
                isOpenRouter={isOpenRouter}
                fallback={cfg.model}
              />
              <div className="h-1.5" />
              <ModelPicker
                label="Backup"
                value={cfg.backupModels?.[f] ?? ""}
                onChange={(v) => setBackup(f, v)}
                feature={f}
                isOpenRouter={isOpenRouter}
                fallback={cfg.model}
              />
            </div>
            );
          })}
        </div>

        <p className="mt-4 text-[11px] text-white/40">
          Translation, chat, and summaries can use your own OpenAI-compatible key.
          Short recordings can also use free on-device captions when supported.
        </p>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            onClick={() => {
              saveCustomAi(DEFAULT_CUSTOM_AI);
              setCfg(DEFAULT_CUSTOM_AI);
              toast.success("Reset — using the built-in AI");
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

function ModelPicker({
  label,
  value,
  onChange,
  feature,
  isOpenRouter,
  fallback,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  feature: AiFeature;
  isOpenRouter: boolean;
  fallback: string;
}) {
  if (!isOpenRouter) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-14 shrink-0 text-[10px] uppercase tracking-wider text-white/40">{label}</div>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={fallback || "model id"}
          className={inputClass}
        />
      </div>
    );
  }
  const options = OPENROUTER_FREE_MODELS.filter((m) => m.good.includes(feature));
  const known = options.some((m) => m.id === value);
  return (
    <div className="flex items-center gap-2">
      <div className="w-14 shrink-0 text-[10px] uppercase tracking-wider text-white/40">{label}</div>
      <select
        value={known ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass + " appearance-none pr-6"}
      >
        <option value="">Use default ({fallback})</option>
        {options.map((m) => (
          <option key={m.id} value={m.id} className="bg-black text-white">
            {m.label}
          </option>
        ))}
      </select>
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
