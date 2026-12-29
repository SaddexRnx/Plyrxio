// Developer tab — API key management + curl examples for /api/public/v1.
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, KeyRound, Trash2, Plus, ShieldAlert } from "lucide-react";
import { listMyApiKeys, createApiKey, revokeApiKey } from "@/lib/apiKeys.functions";

export function DeveloperTab({ origin }: { origin: string }) {
  const qc = useQueryClient();
  const list = useServerFn(listMyApiKeys);
  const create = useServerFn(createApiKey);
  const revoke = useServerFn(revokeApiKey);

  const { data: keys } = useQuery({ queryKey: ["api-keys"], queryFn: () => list() });
  const [name, setName] = useState("");
  const [freshToken, setFreshToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onCreate = async () => {
    if (!name.trim()) return toast.error("Give the key a name");
    setBusy(true);
    try {
      const res = await create({ data: { name: name.trim() } });
      setFreshToken(res.token);
      setName("");
      await qc.invalidateQueries({ queryKey: ["api-keys"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to create key");
    } finally {
      setBusy(false);
    }
  };

  const onRevoke = async (id: string) => {
    if (!confirm("Revoke this key? Callers using it will start getting 401 immediately.")) return;
    try {
      await revoke({ data: { id } });
      await qc.invalidateQueries({ queryKey: ["api-keys"] });
      toast.success("Key revoked");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Revoke failed");
    }
  };

  const copy = async (text: string, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Copy failed");
    }
  };

  const curlTranslate = `curl -X POST ${origin}/api/public/v1/translate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "cues": [{"start":0,"end":2,"text":"Hello"}],
    "targetLang": "ar",
    "targetLabel": "Arabic"
  }'`;

  const curlStatus = `curl ${origin}/api/public/v1/jobs/JOB_ID \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

  return (
    <>
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/50">
          <KeyRound className="h-3.5 w-3.5" /> API keys
        </div>
        <div className="mt-1 text-lg font-semibold">Developer access</div>
        <p className="mt-1 text-xs text-white/50">
          Personal keys for the Plyrxio REST API. Keys are shown once — store them safely. Up to 5
          active keys.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Key name (e.g. Production server)"
            className="min-w-[min(220px,100%)] flex-1 rounded-md border border-white/10 bg-black/40 px-3 py-2 text-sm"
          />
          <button
            onClick={onCreate}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black hover:bg-white/90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Create key
          </button>
        </div>

        {freshToken && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
              <ShieldAlert className="h-4 w-4" /> Copy this key now — it won't be shown again.
            </div>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded bg-black/40 px-2 py-1.5 font-mono text-xs">
                {freshToken}
              </code>
              <button
                onClick={() => copy(freshToken, "Key copied")}
                className="rounded-md border border-white/10 bg-white/5 p-2 hover:bg-white/10"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                onClick={() => setFreshToken(null)}
                className="rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
              >
                Done
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          {keys && keys.length > 0 ? (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="pb-2 pr-3">Name</th>
                  <th className="pb-2 pr-3">Prefix</th>
                  <th className="pb-2 pr-3">Created</th>
                  <th className="pb-2 pr-3">Last used</th>
                  <th className="pb-2 pr-3">Status</th>
                  <th className="pb-2"></th>
                </tr>
              </thead>
              <tbody className="text-white/80">
                {keys.map((k) => (
                  <tr key={k.id} className="border-t border-white/5">
                    <td className="py-2 pr-3">{k.name}</td>
                    <td className="py-2 pr-3 font-mono text-xs text-white/60">{k.keyPrefix}…</td>
                    <td className="py-2 pr-3 text-xs text-white/60">
                      {new Date(k.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2 pr-3 text-xs text-white/60">
                      {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : "—"}
                    </td>
                    <td className="py-2 pr-3 text-xs">
                      {k.revoked ? (
                        <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-red-200">
                          revoked
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                          active
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      {!k.revoked && (
                        <button
                          onClick={() => onRevoke(k.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-red-200 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="rounded-lg border border-dashed border-white/10 bg-black/20 p-6 text-center text-sm text-white/50">
              No API keys yet — create one to use the REST API.
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="text-xs uppercase tracking-wide text-white/50">REST API · v1</div>
        <div className="mt-1 text-lg font-semibold">Quickstart</div>
        <p className="mt-1 text-xs text-white/50">
          Enqueue a translate job, then poll for the result. All endpoints require a Bearer API key.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="min-w-0 break-words text-xs font-medium text-white/70">
                POST /api/public/v1/translate
              </div>
              <button
                onClick={() => copy(curlTranslate)}
                className="rounded-md border border-white/10 bg-white/5 p-1.5 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/60 p-3 text-[11px] text-white/80">
              <code>{curlTranslate}</code>
            </pre>
            <p className="mt-1 text-[11px] text-white/50">
              Returns <code>{'{ id, status: "queued" }'}</code> with HTTP 202.
            </p>
          </div>
          <div className="min-w-0">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="min-w-0 break-words text-xs font-medium text-white/70">
                GET /api/public/v1/jobs/:id
              </div>
              <button
                onClick={() => copy(curlStatus)}
                className="rounded-md border border-white/10 bg-white/5 p-1.5 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-white/10 bg-black/60 p-3 text-[11px] text-white/80">
              <code>{curlStatus}</code>
            </pre>
            <p className="mt-1 text-[11px] text-white/50">
              Poll every 1–3s until <code>status</code> is <code>done</code> or <code>failed</code>.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-white/60">
          Pass a <code>dedupeKey</code> (e.g. a video fingerprint + target language) to reuse
          existing results and cut cost to zero on repeats.
        </div>
      </section>
    </>
  );
}
