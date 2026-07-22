import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Plyrxio" },
      { name: "description", content: "Configure Plyrxio workspace settings, notifications, and playback defaults." },
      { property: "og:title", content: "Plyrxio Settings" },
      { property: "og:description", content: "Configure workspace settings, notifications, and playback defaults." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

function Section({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:grid-cols-[280px_1fr]">
      <div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
        <p className="mt-1 text-xs text-white/50">{desc}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Settings() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-white/50">Workspace, billing, and notifications.</p>
      </div>

      <Section title="Workspace" desc="Public name shown on shared embeds.">
        <label className="block text-xs text-white/60">Name</label>
        <Input defaultValue="Aurora Labs" className="border-white/10 bg-white/5" />
        <label className="block text-xs text-white/60">Support email</label>
        <Input defaultValue="hello@auroralabs.io" className="border-white/10 bg-white/5" />
      </Section>

      <Section title="Notifications" desc="How we reach you about processing and errors.">
        <label className="flex items-center justify-between text-sm text-white">
          Email digest
          <Switch defaultChecked />
        </label>
        <label className="flex items-center justify-between text-sm text-white">
          Processing failures
          <Switch defaultChecked />
        </label>
        <label className="flex items-center justify-between text-sm text-white">
          Weekly analytics
          <Switch />
        </label>
      </Section>

      <div className="flex justify-end">
        <Button
          onClick={() => toast.success("Settings saved")}
          className="bg-white text-black hover:bg-white/90"
        >
          Save changes
        </Button>
      </div>
    </div>
  );
}
