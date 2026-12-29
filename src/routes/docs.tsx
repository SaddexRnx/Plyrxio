// Standalone documentation page: embedding + developer REST API quickstarts.
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Copy, Code2, Globe, Terminal, KeyRound, Zap, BookOpen } from "lucide-react";
import { Logo } from "@/components/landing/Logo";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Plyrxio Docs — Embed & Developer API" },
      {
        name: "description",
        content:
          "Copy-paste snippets to embed the Plyrxio AI media player on any website, plus REST API quickstarts for the /v1/translate and /v1/jobs endpoints.",
      },
      { property: "og:title", content: "Plyrxio Docs — Embed & Developer API" },
      {
        property: "og:description",
        content: "Everything you need to embed Plyrxio and call the developer API.",
      },
      { property: "og:type", content: "article" },
      { property: "og:url", content: `${SITE_URL}/docs` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/docs` }],
  }),
  component: DocsPage,
});

function Snippet({ code, lang = "html" }: { code: string; lang?: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Copied");
    } catch {
      toast.error("Copy failed");
    }
  };
  return (
    <div className="relative mt-3 overflow-hidden rounded-lg border border-white/10 bg-black/60">
      <div className="flex items-center justify-between border-b border-white/5 px-3 py-1.5 text-[10px] uppercase tracking-wide text-white/40">
        <span>{lang}</span>
        <button
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-white/70 hover:bg-white/10"
        >
          <Copy className="h-3 w-3" /> Copy
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-[12px] leading-relaxed text-white/85">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6"
    >
      <div className="mb-4 flex items-center gap-2 text-white">
        <Icon className="h-5 w-5" />
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <div className="space-y-4 text-sm text-white/75">{children}</div>
    </section>
  );
}

function DocsPage() {
  const [embedId, setEmbedId] = useState("pub_xxxxxxxxxxxx");
  const origin = SITE_URL;

  const iframeSnippet = `<iframe
  src="${origin}/embed?id=${embedId}"
  width="100%"
  height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen
  style="border:0; border-radius:12px"
></iframe>`;

  const iframeWithSrc = `<iframe
  src="${origin}/embed?id=${embedId}&src=https://example.com/video.mp4&title=My%20video"
  width="100%" height="480"
  allow="autoplay; fullscreen; picture-in-picture"
  allowfullscreen style="border:0"
></iframe>`;

  const wordpress = `<!-- WordPress: paste into a "Custom HTML" block -->
<iframe src="${origin}/embed?id=${embedId}"
        width="100%" height="480" allowfullscreen
        allow="autoplay; fullscreen; picture-in-picture"
        style="border:0"></iframe>`;

  const reactSnippet = `export function Player() {
  return (
    <iframe
      src="${origin}/embed?id=${embedId}"
      width="100%"
      height={480}
      allow="autoplay; fullscreen; picture-in-picture"
      allowFullScreen
      style={{ border: 0, borderRadius: 12 }}
    />
  );
}`;

  const responsive = `<div style="position:relative;padding-top:56.25%;">
  <iframe
    src="${origin}/embed?id=${embedId}"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:12px"
    allow="autoplay; fullscreen; picture-in-picture"
    allowfullscreen
  ></iframe>
</div>`;

  const curlTranslate = `curl -X POST ${origin}/api/public/v1/translate \\
  -H "Authorization: Bearer plx_live_xxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "cues": [{"start":0,"end":2,"text":"Hello"}],
    "targetLang": "ar",
    "targetLabel": "Arabic",
    "dedupeKey": "myvideo-abcd-ar"
  }'`;

  const curlStatus = `curl ${origin}/api/public/v1/jobs/JOB_ID \\
  -H "Authorization: Bearer plx_live_xxx"`;

  const nodeExample = `const res = await fetch("${origin}/api/public/v1/translate", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.PLYRXIO_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    cues: [{ start: 0, end: 2, text: "Hello" }],
    targetLang: "ar",
    targetLabel: "Arabic",
  }),
});
const { id } = await res.json();

// Poll until done
while (true) {
  const r = await fetch(\`${origin}/api/public/v1/jobs/\${id}\`, {
    headers: { Authorization: \`Bearer \${process.env.PLYRXIO_API_KEY}\` },
  });
  const job = await r.json();
  if (job.status === "done" || job.status === "failed") { console.log(job); break; }
  await new Promise(r => setTimeout(r, 2000));
}`;

  return (
    <div className="min-h-screen bg-[oklch(0.11_0_0)] text-white">
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[oklch(0.11_0_0)]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="hidden text-xs uppercase tracking-wide text-white/40 sm:inline">
              Docs
            </span>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav className="sticky top-24 space-y-1 text-sm">
            {[
              { href: "#quickstart", label: "Quickstart", icon: Zap },
              { href: "#embed", label: "Embed on any site", icon: Globe },
              { href: "#frameworks", label: "Framework snippets", icon: Code2 },
              { href: "#params", label: "Embed parameters", icon: BookOpen },
              { href: "#api-keys", label: "API keys", icon: KeyRound },
              { href: "#rest-api", label: "REST API", icon: Terminal },
            ].map((i) => (
              <a
                key={i.href}
                href={i.href}
                className="flex items-center gap-2 rounded-md px-3 py-2 text-white/60 hover:bg-white/5 hover:text-white"
              >
                <i.icon className="h-4 w-4" /> {i.label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
              <BookOpen className="h-3.5 w-3.5" /> Documentation
            </span>
            <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Embed Plyrxio & call the API</h1>
            <p className="mt-2 text-white/60">
              Copy-paste snippets to add the AI media player to any website, plus a REST API for
              programmatic translation.
            </p>
          </div>

          <Section id="quickstart" icon={Zap} title="Quickstart">
            <ol className="list-decimal space-y-2 pl-5 text-white/75">
              <li>
                Sign up and start your free 24-hour trial at{" "}
                <Link to="/auth" className="text-white underline">
                  /auth
                </Link>
                .
              </li>
              <li>
                Open the{" "}
                <Link to="/dashboard" className="text-white underline">
                  dashboard
                </Link>{" "}
                → <strong>Embeds</strong> → create a project. You get a{" "}
                <code className="rounded bg-black/40 px-1 break-words">public_embed_id</code>.
              </li>
              <li>
                Add your allowed domains (wildcards like{" "}
                <code className="rounded bg-black/40 px-1 break-words">*.example.com</code>{" "}
                supported).
              </li>
              <li>Paste the iframe snippet below into your site.</li>
            </ol>

            <div className="rounded-lg border border-white/10 bg-black/30 p-3">
              <label className="text-[11px] uppercase tracking-wide text-white/50">
                Your embed id
              </label>
              <input
                value={embedId}
                onChange={(e) => setEmbedId(e.target.value)}
                placeholder="pub_xxxxxxxxxxxx"
                className="mt-1 w-full rounded-md border border-white/10 bg-black/40 px-3 py-2 font-mono text-sm text-white"
              />
              <p className="mt-1 text-[11px] text-white/40">
                Replaces <code>pub_xxxxxxxxxxxx</code> in every snippet on this page.
              </p>
            </div>
          </Section>

          <Section id="embed" icon={Globe} title="Embed on any site">
            <p>The simplest way — a single iframe. It works on desktop, tablet, and mobile.</p>
            <Snippet code={iframeSnippet} />

            <p className="pt-2">Prefer a fluid 16:9 wrapper? Use this responsive block.</p>
            <Snippet code={responsive} />

            <p className="pt-2">
              Pass a video URL directly on the query string (skip the file picker):
            </p>
            <Snippet code={iframeWithSrc} />
          </Section>

          <Section id="frameworks" icon={Code2} title="Framework snippets">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-white/50">
                WordPress
              </div>
              <Snippet code={wordpress} />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-white/50">
                React / Next.js
              </div>
              <Snippet code={reactSnippet} lang="tsx" />
            </div>
          </Section>

          <Section id="params" icon={BookOpen} title="Embed parameters">
            <p>
              All optional. Append to the iframe <code>src</code> as query params.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-white/40">
                  <tr>
                    <th className="pb-2 pr-4">Param</th>
                    <th className="pb-2 pr-4">Values</th>
                    <th className="pb-2">Description</th>
                  </tr>
                </thead>
                <tbody className="text-white/80">
                  {[
                    ["id", "pub_…", "Your embed project id (required)"],
                    ["src", "https URL", "Pre-load a video URL"],
                    ["title", "string", "Overlay title"],
                    ["theme", "dark | light", "Player theme"],
                    ["ccSize", "sm | md | lg | xl", "Caption size"],
                    ["ccTheme", "default | yellow | white", "Caption color"],
                    ["ccBg", "0–100", "Caption background opacity"],
                    ["ccPos", "bottom | top", "Caption position"],
                    ["fontSize", "12–36", "Explicit caption font size"],
                    ["bgOpacity", "0–100", "Alias for ccBg"],
                    ["position", "bottom | top", "Alias for ccPos"],
                  ].map(([p, v, d]) => (
                    <tr key={p} className="border-t border-white/5">
                      <td className="py-2 pr-4 font-mono text-xs">{p}</td>
                      <td className="py-2 pr-4 font-mono text-xs text-white/60">{v}</td>
                      <td className="py-2 text-white/70">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="api-keys" icon={KeyRound} title="API keys">
            <p>
              Create personal API keys in{" "}
              <Link to="/dashboard" className="text-white underline">
                Dashboard → Developer
              </Link>
              . Keys are shown once — store them safely. Up to 5 active keys per account.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-white/70">
              <li>
                Prefix: <code className="rounded bg-black/40 px-1 break-words">plx_live_…</code>
              </li>
              <li>
                Auth header:{" "}
                <code className="rounded bg-black/40 px-1 break-words">
                  Authorization: Bearer plx_live_…
                </code>
              </li>
              <li>
                Revoke anytime — callers get <code>401</code> immediately.
              </li>
            </ul>
          </Section>

          <Section id="rest-api" icon={Terminal} title="REST API · v1">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-white/50">
                POST /api/public/v1/translate
              </div>
              <p className="mt-1">
                Enqueue a translation job. Returns <code>{'{ id, status: "queued" }'}</code> with
                HTTP 202.
              </p>
              <Snippet code={curlTranslate} lang="bash" />
              <p className="mt-2 text-[12px] text-white/50">
                Pass a <code>dedupeKey</code> (e.g. video fingerprint + target lang) to reuse
                existing results and cut cost to zero on repeats.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-white/50">
                GET /api/public/v1/jobs/:id
              </div>
              <p className="mt-1">
                Poll every 1–3 s until <code>status</code> is <code>done</code> or{" "}
                <code>failed</code>.
              </p>
              <Snippet code={curlStatus} lang="bash" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-white/50">
                Node.js example
              </div>
              <Snippet code={nodeExample} lang="javascript" />
            </div>
          </Section>

          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-6 text-center">
            <p className="text-sm text-white/70">Ready to embed?</p>
            <Link
              to="/auth"
              search={{ mode: "signup" }}
              className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-white/90"
            >
              Start free trial
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-white/40">
        © {new Date().getFullYear()} Plyrxio ·{" "}
        <Link to="/" className="hover:text-white/70">
          Home
        </Link>
      </footer>
    </div>
  );
}
