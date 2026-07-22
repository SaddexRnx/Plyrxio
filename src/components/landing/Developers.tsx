import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Reveal } from "./motion-primitives";
import { Check, Copy } from "lucide-react";
import { DEFAULT_DEMO, pickRandomDemo } from "@/lib/demoVideos";

function highlight(code: string) {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let out = escape(code);
  out = out.replace(/(&quot;|&#039;|`)(.*?)\1/g, '<span style="color:oklch(0.95 0 0)">$1$2$1</span>');
  out = out.replace(/(".*?")/g, '<span style="color:oklch(0.95 0 0)">$1</span>');
  out = out.replace(
    /\b(import|from|export|default|const|let|return|function|async|await|new)\b/g,
    '<span style="color:oklch(1 0 0);font-weight:600">$1</span>',
  );
  out = out.replace(/(&lt;\/?[a-zA-Z][^&]*?&gt;)/g, '<span style="color:oklch(0.85 0 0)">$1</span>');
  out = out.replace(/(\/\/[^\n]*)/g, '<span style="color:oklch(0.55 0.02 265)">$1</span>');
  return out;
}

export function Developers() {
  const [origin, setOrigin] = useState("");
  const [defaultDemo, setDefaultDemo] = useState(DEFAULT_DEMO.url);
  useEffect(() => {
    setOrigin(window.location.origin);
    const next = pickRandomDemo().url;
    setDefaultDemo(next);
    setVideoUrl(next);
  }, []);

  const [videoUrl, setVideoUrl] = useState(DEFAULT_DEMO.url);
  const [copied, setCopied] = useState<string | null>(null);

  const embedSrc = useMemo(
    () => (origin ? `${origin}/player-preview?embed=1&src=${encodeURIComponent(videoUrl)}` : ""),
    [origin, videoUrl],
  );

  const snippets = useMemo(() => {
    const base = origin || "https://your-plyrxio-domain.com";
    const src = `${base}/player-preview?embed=1&src=${encodeURIComponent(videoUrl)}`;
    return {
      embed: `<!-- Plyrxio · drop-in responsive embed.
     Works on WordPress, Wix, Squarespace, Webflow, Notion, plain HTML. -->
<div style="position:relative;width:100%;padding-top:56.25%">
  <iframe
    src="${src}"
    style="position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:12px"
    allow="autoplay; fullscreen; picture-in-picture; microphone; clipboard-write"
    allowfullscreen loading="lazy"
  ></iframe>
</div>`,
      react: `// Plyrxio · React / Next.js — no npm package required
export function Plyrxio({ src }: { src: string }) {
  const url = \`${base}/player-preview?embed=1&src=\${encodeURIComponent(src)}\`;
  return (
    <div style={{ position: "relative", paddingTop: "56.25%" }}>
      <iframe
        src={url}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
        allow="autoplay; fullscreen; picture-in-picture; microphone"
        allowFullScreen
      />
    </div>
  );
}`,
      wp: `<!-- WordPress · paste into a "Custom HTML" block.
     Wix / Squarespace / Webflow · use the HTML / Embed block. -->
<iframe
  src="${src}"
  width="100%" height="480"
  style="border:0;border-radius:12px;aspect-ratio:16/9"
  allow="autoplay; fullscreen; picture-in-picture; microphone"
  allowfullscreen loading="lazy"
></iframe>`,
    };
  }, [origin, videoUrl]);

  const copy = (key: string, value: string) => {
    void navigator.clipboard.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <section id="developers" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
              Embed Plyrxio anywhere · One line of HTML
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
              Try Plyrxio live, then paste it on your site.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              The player below is the real Plyrxio — change the URL, grab the snippet, drop it into any website.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mt-12">
          <div className="mx-auto max-w-4xl">
            <div className="mb-3 flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-2 sm:flex-row">
              <input
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                spellCheck={false}
                placeholder="https://.../your-video.mp4"
                className="flex-1 rounded-md bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-white/30 focus:outline-none"
              />
              <button
                onClick={() => setVideoUrl(defaultDemo)}
                className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
              >
                Reset to demo
              </button>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[var(--shadow-soft)]">
              <div style={{ position: "relative", paddingTop: "56.25%" }}>
                {embedSrc && (
                  <iframe
                    key={embedSrc}
                    src={embedSrc}
                    title="Plyrxio live embed"
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                    allow="autoplay; fullscreen; picture-in-picture; microphone; clipboard-write"
                    allowFullScreen
                  />
                )}
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Fully responsive on desktop, tablet, and mobile.
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.2} className="mt-12">
          <div className="glass mx-auto max-w-3xl rounded-2xl p-2 shadow-[var(--shadow-soft)]">
            <Tabs defaultValue="embed" className="w-full">
              <div className="flex items-center justify-between px-2 pt-1">
                <TabsList className="h-9 rounded-full border border-white/10 bg-white/[0.04] p-1">
                  <TabsTrigger value="embed" className="rounded-full px-4 text-xs data-[state=active]:bg-white/10 data-[state=active]:text-foreground">HTML</TabsTrigger>
                  <TabsTrigger value="react" className="rounded-full px-4 text-xs data-[state=active]:bg-white/10 data-[state=active]:text-foreground">React</TabsTrigger>
                  <TabsTrigger value="wp" className="rounded-full px-4 text-xs data-[state=active]:bg-white/10 data-[state=active]:text-foreground">WordPress / Wix</TabsTrigger>
                </TabsList>
              </div>

              {Object.entries(snippets).map(([key, code]) => (
                <TabsContent key={key} value={key} className="mt-2">
                  <div className="relative rounded-xl bg-[oklch(0.11_0.02_265)] p-5 font-mono text-[12.5px] leading-relaxed ring-1 ring-white/5">
                    <button
                      onClick={() => copy(key, code)}
                      className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
                    >
                      {copied === key ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied === key ? "Copied" : "Copy"}
                    </button>
                    <pre className="overflow-x-auto pr-16 text-foreground/85">
                      <code dangerouslySetInnerHTML={{ __html: highlight(code) }} />
                    </pre>
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            <div className="grid gap-3 px-2 py-4 sm:grid-cols-3">
              {[
                { t: "1. Copy", d: "Grab the snippet above." },
                { t: "2. Paste", d: "Drop it into any page, block, or CMS." },
                { t: "3. Done", d: "Works on mobile, tablet, desktop." },
              ].map((s) => (
                <div key={s.t} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                  <div className="text-foreground">{s.t}</div>
                  <p className="mt-1 text-muted-foreground">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
