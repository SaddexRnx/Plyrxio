import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  LogOut,
  Clock,
  Eye,
  EyeOff,
  Boxes,
  Settings2,
  Coins,
  BarChart3,
  ListChecks,
  Code2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/landing/Logo";
import { getMyTrial } from "@/lib/trial.functions";
import { getMyAiSettings, saveMyAiSettings } from "@/lib/aiSettings.functions";
import { FREE_ROUTER, FEATURE_LABELS, type AiFeature } from "@/lib/customAi";
import { useFreeModels } from "@/lib/openrouterModels";
import { EmbedsTab } from "@/components/dashboard/EmbedsTab";
import { CostsTab } from "@/components/dashboard/CostsTab";
import { AnalyticsTab } from "@/components/dashboard/AnalyticsTab";
import { JobsTab } from "@/components/dashboard/JobsTab";
import { DeveloperTab } from "@/components/dashboard/DeveloperTab";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Plyrxio" },
      { name: "description", content: "Your Plyrxio trial, embed link, and AI configuration." },
      { property: "og:title", content: "Plyrxio Dashboard" },
      { property: "og:description", content: "Manage your Plyrxio trial and AI settings." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const FEATURES: AiFeature[] = ["summary", "chat", "translate", "speakers"];

function useCountdown(target: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!target) return "";
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return "Expired";
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return `${h}h ${m}m ${s}s`;
}

function Dashboard() {
  const nav = useNavigate();
  const qc = useQueryClient();
  const getTrial = useServerFn(getMyTrial);
  const getSettings = useServerFn(getMyAiSettings);
  const saveSettings = useServerFn(saveMyAiSettings);

  const { data: trial } = useQuery({ queryKey: ["trial"], queryFn: () => getTrial() });
  const { data: settings } = useQuery({ queryKey: ["ai-settings"], queryFn: () => getSettings() });

  const countdown = useCountdown(trial?.trialExpiresAt);
  const origin = typeof window !== "undefined" ? window.location.origin : SITE_URL;

  const [tab, setTab] = useState<"embeds" | "analytics" | "jobs" | "costs" | "ai" | "dev">(
    "embeds",
  );

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    nav({ to: "/auth", replace: true });
  };

  return (
    <div className="min-h-screen bg-[oklch(0.11_0_0)] text-white">
      <header className="border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-white/60 sm:inline">{trial?.email}</span>
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        <section className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/50">
            <Clock className="h-3.5 w-3.5" /> Trial
          </div>
          <div
            className={`mt-2 text-3xl font-bold ${trial?.trialActive ? "text-emerald-300" : "text-red-300"}`}
          >
            {countdown}
          </div>
          <p className="mt-1 text-xs text-white/50">
            {trial?.trialActive ? "remaining on your free trial" : "your trial has expired"}
          </p>
        </section>

        <div className="mb-5 grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-white/[0.03] p-1 text-xs sm:text-sm md:flex">
          <button
            onClick={() => setTab("embeds")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "embeds" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <Boxes className="h-4 w-4 shrink-0" /> Embeds
          </button>
          <button
            onClick={() => setTab("analytics")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "analytics" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" /> Analytics
          </button>
          <button
            onClick={() => setTab("jobs")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "jobs" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <ListChecks className="h-4 w-4 shrink-0" /> Jobs
          </button>
          <button
            onClick={() => setTab("costs")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "costs" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <Coins className="h-4 w-4 shrink-0" /> Costs
          </button>
          <button
            onClick={() => setTab("ai")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "ai" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <Settings2 className="h-4 w-4 shrink-0" /> AI provider
          </button>
          <button
            onClick={() => setTab("dev")}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 py-2.5 transition sm:px-3 sm:py-2 ${tab === "dev" ? "bg-white/10 text-white" : "text-white/60 hover:text-white"}`}
          >
            <Code2 className="h-4 w-4 shrink-0" /> Developer
          </button>
        </div>

        {tab === "embeds" && <EmbedsTab origin={origin} />}
        {tab === "analytics" && <AnalyticsTab />}
        {tab === "jobs" && <JobsTab />}
        {tab === "costs" && <CostsTab />}
        {tab === "ai" && (
          <>
            <AiSettingsCard
              settings={settings}
              onSave={async (payload) => {
                await saveSettings({ data: payload });
                await qc.invalidateQueries({ queryKey: ["ai-settings"] });
                toast.success("AI settings saved");
              }}
            />
            <OpenRouterGuide />
          </>
        )}
        {tab === "dev" && <DeveloperTab origin={origin} />}
      </main>
    </div>
  );
}

function AiSettingsCard({
  settings,
  onSave,
}: {
  settings: Awaited<ReturnType<typeof getMyAiSettings>> | undefined;
  onSave: (p: {
    enabled: boolean;
    baseUrl: string;
    apiKey?: string;
    clearApiKey?: boolean;
    defaultModel: string;
    models: Record<string, string>;
    backupModels: Record<string, string>;
  }) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(false);
  const [baseUrl, setBaseUrl] = useState("https://openrouter.ai/api/v1");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [defaultModel, setDefaultModel] = useState(FREE_ROUTER);
  const [models, setModels] = useState<Record<string, string>>({});
  const [backupModels, setBackupModels] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.enabled);
    setBaseUrl(settings.baseUrl);
    setDefaultModel(settings.defaultModel);
    setModels(settings.models);
    setBackupModels(settings.backupModels);
  }, [settings]);

  // Suggestions only: any model id can be typed, so every provider works.
  const isOpenRouter = /openrouter\.ai/i.test(baseUrl);
  const freeModels = useFreeModels(isOpenRouter);
  const list = isOpenRouter ? "free-models" : undefined;

  const submit = async () => {
    setBusy(true);
    try {
      await onSave({
        enabled,
        baseUrl,
        apiKey: apiKey.trim() ? apiKey.trim() : undefined,
        defaultModel,
        models,
        backupModels,
      });
      setApiKey("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wide text-white/50">AI provider</div>
          <div className="mt-1 text-lg font-semibold">Bring your own key</div>
          <p className="mt-1 text-xs text-white/50">
            OpenRouter, OpenAI, Groq, Together, or any OpenAI-compatible endpoint. Your key is
            encrypted at rest.
          </p>
        </div>
        <label className="inline-flex shrink-0 items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-white"
          />
          Enabled
        </label>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label className="text-xs text-white/60">Base URL</label>
          <input
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="mt-1 w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
            placeholder="https://openrouter.ai/api/v1"
          />
        </div>
        <div>
          <label className="text-xs text-white/60">
            API key{" "}
            {settings?.apiKeyMask && (
              <span className="text-white/40">· current {settings.apiKeyMask}</span>
            )}
          </label>
          <div className="mt-1 flex gap-2">
            <input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={settings?.hasApiKey ? "Leave blank to keep existing" : "sk-or-v1-…"}
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="rounded-md border border-white/10 bg-white/5 px-2 hover:bg-white/10"
              aria-label="Toggle"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs text-white/60">Default model</label>
          <datalist id="free-models">
            {freeModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </datalist>
          <input
            list={list}
            value={defaultModel}
            onChange={(e) => setDefaultModel(e.target.value)}
            placeholder="Model id"
            className="mt-1 w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f} className="rounded-lg border border-white/10 bg-black/20 p-3">
            <div className="text-xs font-medium">{FEATURE_LABELS[f]}</div>
            <div className="mt-2 space-y-2">
              <div>
                <label className="text-[10px] uppercase tracking-wide text-white/40">Primary</label>
                <input
                  list={list}
                  value={models[f] ?? ""}
                  onChange={(e) => setModels((m) => ({ ...m, [f]: e.target.value }))}
                  placeholder="Same as default"
                  className="mt-0.5 w-full rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wide text-white/40">Backup</label>
                <input
                  list={list}
                  value={backupModels[f] ?? ""}
                  onChange={(e) => setBackupModels((m) => ({ ...m, [f]: e.target.value }))}
                  placeholder="None"
                  className="mt-0.5 w-full rounded-md border border-white/10 bg-black/40 px-2 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <button
          onClick={submit}
          disabled={busy}
          className="rounded-lg bg-white px-5 py-2 text-sm font-medium text-black hover:bg-white/90 disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save AI settings"}
        </button>
      </div>
    </section>
  );
}

function OpenRouterGuide() {
  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="text-xs uppercase tracking-wide text-white/50">
        How to get a free OpenRouter key
      </div>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-white/80">
        <li>
          Open{" "}
          <a className="underline" target="_blank" rel="noreferrer" href="https://openrouter.ai/">
            openrouter.ai
          </a>{" "}
          and sign up (Google or email — it's free).
        </li>
        <li>
          Go to{" "}
          <a
            className="underline"
            target="_blank"
            rel="noreferrer"
            href="https://openrouter.ai/settings/keys"
          >
            Settings → Keys
          </a>{" "}
          and click <em>Create Key</em>. Give it a name like "Plyrxio".
        </li>
        <li>
          Copy the key (starts with <code className="rounded bg-black/40 px-1">sk-or-v1-…</code>).
        </li>
        <li>
          Paste it above, leave the base URL as{" "}
          <code className="rounded bg-black/40 px-1 break-words">https://openrouter.ai/api/v1</code>
          , tick <em>Enabled</em>, and hit <em>Save</em>.
        </li>
        <li>
          Use any <code className="rounded bg-black/40 px-1">:free</code> model — Plyrxio will retry
          & fall back automatically if one is rate-limited.
        </li>
      </ol>
      <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-white/60">
        Prefer another provider? Set <em>Base URL</em> to any OpenAI-compatible endpoint (OpenAI,
        Groq, Together, Fireworks, local vLLM) and paste that provider's key.
      </div>
    </section>
  );
}
