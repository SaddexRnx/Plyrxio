import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Plus,
  Power,
  Globe,
  ExternalLink,
  BarChart3,
} from "lucide-react";
import {
  listMyEmbedProjects,
  createEmbedProject,
  updateEmbedProject,
  regenerateEmbedSecret,
  deleteEmbedProject,
  type EmbedProject,
} from "@/lib/embedProjects.functions";
import { getMyUsage } from "@/lib/usage.functions";

export function EmbedsTab({ origin }: { origin: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listMyEmbedProjects);
  const create = useServerFn(createEmbedProject);
  const update = useServerFn(updateEmbedProject);
  const regen = useServerFn(regenerateEmbedSecret);
  const remove = useServerFn(deleteEmbedProject);
  const getUsage = useServerFn(getMyUsage);

  const { data: projects } = useQuery({ queryKey: ["embed-projects"], queryFn: () => list() });
  const { data: usage } = useQuery({ queryKey: ["usage"], queryFn: () => getUsage() });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["embed-projects"] });
  const invalidateUsage = () => qc.invalidateQueries({ queryKey: ["usage"] });

  const createMut = useMutation({
    mutationFn: (name: string) => create({ data: { name } }),
    onSuccess: () => {
      toast.success("Embed created");
      invalidate();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [newName, setNewName] = useState("");

  return (
    <div className="space-y-6">
      {usage && <UsageCard usage={usage} />}

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-3">
          <div>
            <div className="text-lg font-semibold">Embed projects</div>
            <p className="mt-1 text-xs text-white/50">
              Each project has a public ID (safe to expose in HTML), a private secret, and a domain
              whitelist.
            </p>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (newName.trim()) {
                createMut.mutate(newName.trim());
                setNewName("");
              }
            }}
          >
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New embed name"
              className="min-w-0 flex-1 rounded-md md:w-48 md:flex-none border border-white/10 bg-black/40 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={createMut.isPending}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-3 py-2 text-sm font-medium text-black hover:bg-white/90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Create
            </button>
          </form>
        </div>
      </section>

      <div className="space-y-4">
        {projects?.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-white/50">
            No embed projects yet — create one above.
          </div>
        )}
        {projects?.map((p) => (
          <EmbedProjectCard
            key={p.id}
            project={p}
            origin={origin}
            onUpdate={async (patch) => {
              await update({ data: { id: p.id, ...patch } });
              invalidate();
            }}
            onRegen={async () => {
              await regen({ data: { id: p.id } });
              toast.success("Secret regenerated");
              invalidate();
            }}
            onDelete={async () => {
              await remove({ data: { id: p.id } });
              toast.success("Deleted");
              invalidate();
              invalidateUsage();
            }}
          />
        ))}
      </div>
    </div>
  );
}

function UsageCard({ usage }: { usage: Awaited<ReturnType<typeof getMyUsage>> }) {
  const rows: Array<{ label: string; used: number; limit: number; unit?: string }> = [
    {
      label: "STT minutes",
      used: usage.usage.sttMinutes,
      limit: usage.limits.sttMinutesPerMonth,
      unit: "min",
    },
    {
      label: "Translations",
      used: usage.usage.translationRequests,
      limit: usage.limits.translationRequestsPerMonth,
    },
    {
      label: "AI chat/summary",
      used: usage.usage.aiChatRequests,
      limit: usage.limits.aiChatRequestsPerMonth,
    },
    { label: "Embed loads", used: usage.usage.embedLoads, limit: 999_999 },
  ];
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/50">
        <BarChart3 className="h-3.5 w-3.5" /> Usage this month ({usage.limits.label} plan)
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => {
          const pct = Math.min(100, r.limit === 999_999 ? 0 : (r.used / r.limit) * 100);
          const critical = pct >= 90;
          return (
            <div key={r.label}>
              <div className="flex items-baseline justify-between text-xs text-white/60">
                <span>{r.label}</span>
                <span className={critical ? "text-red-300" : "text-white/70"}>
                  {Math.round(r.used)}
                  {r.limit === 999_999 ? "" : ` / ${r.limit}`}
                  {r.unit ? ` ${r.unit}` : ""}
                </span>
              </div>
              {r.limit !== 999_999 && (
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full ${critical ? "bg-red-400" : "bg-emerald-400"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EmbedProjectCard({
  project,
  origin,
  onUpdate,
  onRegen,
  onDelete,
}: {
  project: EmbedProject;
  origin: string;
  onUpdate: (
    patch: Partial<{ name: string; status: "active" | "disabled"; allowedDomains: string[] }>,
  ) => Promise<void>;
  onRegen: () => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [domainInput, setDomainInput] = useState("");
  const [name, setName] = useState(project.name);
  const [confirmDel, setConfirmDel] = useState(false);

  const embedUrl = `${origin}/embed?id=${project.publicEmbedId}`;
  const iframe = `<iframe src="${embedUrl}" width="100%" height="480" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="border:0;border-radius:12px"></iframe>`;

  const copy = async (v: string, key: string) => {
    try {
      await navigator.clipboard.writeText(v);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  const addDomain = async () => {
    const d = domainInput.trim();
    if (!d) return;
    if (project.allowedDomains.includes(d)) {
      setDomainInput("");
      return;
    }
    await onUpdate({ allowedDomains: [...project.allowedDomains, d] });
    setDomainInput("");
  };
  const removeDomain = async (d: string) => {
    await onUpdate({ allowedDomains: project.allowedDomains.filter((x) => x !== d) });
  };

  const disabled = project.status === "disabled";

  return (
    <section
      className={`rounded-2xl border p-5 transition ${disabled ? "border-white/5 bg-white/[0.01] opacity-70" : "border-white/10 bg-white/[0.03]"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                if (name.trim() && name !== project.name) void onUpdate({ name: name.trim() });
              }}
              className="min-w-0 max-w-full bg-transparent text-lg font-semibold outline-none focus:border-white/20 border-b border-transparent"
            />
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] uppercase ${disabled ? "bg-red-500/20 text-red-200" : "bg-emerald-500/20 text-emerald-200"}`}
            >
              {project.status}
            </span>
          </div>
          <div className="mt-1 break-all font-mono text-xs text-white/50">
            {project.publicEmbedId}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onUpdate({ status: disabled ? "active" : "disabled" })}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:bg-white/10"
          >
            <Power className="h-3.5 w-3.5" /> {disabled ? "Enable" : "Disable"}
          </button>
          <button
            onClick={() => {
              if (window.confirm("Regenerate secret? Existing signed requests will stop working."))
                void onRegen();
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Regen secret
          </button>
          {confirmDel ? (
            <button
              onClick={() => void onDelete()}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-500/80 px-2.5 py-1.5 text-xs text-white hover:bg-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" /> Confirm delete
            </button>
          ) : (
            <button
              onClick={() => setConfirmDel(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label className="text-xs text-white/60">Embed script (safe to paste anywhere)</label>
          <div className="mt-1 flex gap-2">
            <textarea
              readOnly
              value={iframe}
              rows={3}
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-xs font-mono"
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="flex flex-col gap-1">
              <button
                onClick={() => copy(iframe, "iframe")}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:bg-white/10"
              >
                {copied === "iframe" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <a
                href={embedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs hover:bg-white/10"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          <div className="mt-2 text-[11px] text-white/40">
            Secret: <code className="font-mono">{project.secretKeyMask}</code> (server-side only,
            never exposed)
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs text-white/60">
            <Globe className="h-3.5 w-3.5" /> Allowed domains{" "}
            {project.allowedDomains.length === 0 && (
              <span className="text-amber-300/70">· open to all sites</span>
            )}
          </label>
          <div className="mt-1 flex gap-2">
            <input
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void addDomain())}
              placeholder="example.com or *.example.com"
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-xs"
            />
            <button
              onClick={() => void addDomain()}
              className="rounded-md bg-white px-3 py-2 text-xs font-medium text-black hover:bg-white/90"
            >
              Add
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {project.allowedDomains.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1 text-[11px]"
              >
                <span className="min-w-0 break-all">{d}</span>
                <button
                  onClick={() => void removeDomain(d)}
                  className="text-white/40 hover:text-red-300"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
