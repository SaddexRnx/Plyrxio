import { createFileRoute } from "@tanstack/react-router";
import { Plus, Copy, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiKeys } from "@/components/app/mockData";

export const Route = createFileRoute("/app/keys")({
  head: () => ({
    meta: [
      { title: "API Keys — Plyrxio" },
      { name: "description", content: "Manage Plyrxio API keys for media ingestion and embed automation." },
      { property: "og:title", content: "Plyrxio API Keys" },
      { property: "og:description", content: "Manage API keys for media ingestion and embed automation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ApiKeys,
});

function ApiKeys() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">API Keys</h1>
          <p className="mt-1 text-sm text-white/50">
            Programmatically ingest videos and manage embeds.
          </p>
        </div>
        <Button className="bg-white text-black hover:bg-white/90">
          <Plus className="mr-1 h-4 w-4" /> New Key
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        <table className="w-full text-sm">
          <thead className="border-b border-white/10 bg-white/[0.02] text-left text-xs uppercase tracking-wider text-white/40">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Token</th>
              <th className="px-5 py-3 font-medium">Created</th>
              <th className="px-5 py-3 font-medium">Last used</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {apiKeys.map((k) => (
              <tr key={k.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                <td className="px-5 py-4 font-medium text-white">{k.name}</td>
                <td className="px-5 py-4">
                  <span className="rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-white/70">
                    {k.token}
                  </span>
                </td>
                <td className="px-5 py-4 text-white/60">{k.created}</td>
                <td className="px-5 py-4 text-white/60">{k.lastUsed}</td>
                <td className="px-5 py-4 text-right">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(k.token);
                      toast.success("API key copied");
                    }}
                    className="mr-1 grid h-8 w-8 place-items-center rounded-md text-white/60 hover:bg-white/5 hover:text-white"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button className="grid h-8 w-8 place-items-center rounded-md text-white/60 hover:bg-white/5 hover:text-white">
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
