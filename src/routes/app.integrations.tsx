import { createFileRoute } from "@tanstack/react-router";
import { EmbedGenerator } from "@/components/app/EmbedGenerator";

export const Route = createFileRoute("/app/integrations")({
  head: () => ({
    meta: [
      { title: "Embeds & Integrations — Plyrxio" },
      { name: "description", content: "Generate responsive Plyrxio embed code for websites, CMS pages, and apps." },
      { property: "og:title", content: "Plyrxio Embeds & Integrations" },
      { property: "og:description", content: "Generate responsive embed code for websites, CMS pages, and apps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Integrations,
});

function Integrations() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Integrations & Embeds
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Generate production-ready embed code in one line, for any platform.
        </p>
      </div>

      <EmbedGenerator />
    </div>
  );
}
