import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Reveal } from "./motion-primitives";
import { motion } from "framer-motion";

const snippets: Record<string, { lang: string; code: string }> = {
  embed: {
    lang: "html",
    code: `<script
  src="https://cdn.omniplayer.ai/v1.js"
  data-id="mv-892abc"
  data-lang="auto"
  data-summary="true"
></script>`,
  },
  react: {
    lang: "tsx",
    code: `import { OmniPlayer } from "@omniplayer/react";

export default function Page() {
  return (
    <OmniPlayer
      src="https://cdn.example.com/keynote.mp4"
      aiTranslation
      autoSummary
      lipSync="neural"
      voiceQA
    />
  );
}`,
  },
  api: {
    lang: "ts",
    code: `const res = await fetch("https://api.omniplayer.ai/v1/summary", {
  method: "POST",
  headers: { Authorization: \`Bearer \${API_KEY}\` },
  body: JSON.stringify({
    source: "https://cdn.example.com/keynote.mp4",
    language: "es",
    format: "markdown",
  }),
});

const { summary, chapters } = await res.json();`,
  },
};

const ecosystem = ["React", "Vue", "Svelte", "Next.js", "Webflow", "WordPress (Soon)", "Shopify (Soon)"];

// Extremely lightweight syntax highlighter
function highlight(code: string) {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let out = escape(code);
  out = out.replace(/(&quot;|&#039;|`)(.*?)\1/g, '<span style="color:oklch(0.85 0.15 190)">$1$2$1</span>');
  out = out.replace(/(".*?")/g, '<span style="color:oklch(0.85 0.15 190)">$1</span>');
  out = out.replace(/\b(import|from|export|default|const|let|return|function|async|await|new)\b/g,
    '<span style="color:oklch(0.72 0.19 295);font-weight:600">$1</span>');
  out = out.replace(/\b(true|false|null)\b/g, '<span style="color:oklch(0.78 0.16 220)">$1</span>');
  out = out.replace(/(&lt;\/?[a-zA-Z][^&]*?&gt;)/g, '<span style="color:oklch(0.78 0.16 220)">$1</span>');
  out = out.replace(/(\/\/[^\n]*)/g, '<span style="color:oklch(0.55 0.02 265)">$1</span>');
  return out;
}

export function Developers() {
  return (
    <section id="developers" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground">
              Developer Experience
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold tracking-[-0.02em] sm:text-5xl">
              Integrate in <span className="text-gradient">60 seconds.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
              Built for developers, loved by creators. Drop our lightweight SDK into any project.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.15} className="mt-12">
          <div className="glass mx-auto max-w-3xl rounded-2xl p-2 shadow-[var(--shadow-soft)]">
            <Tabs defaultValue="embed" className="w-full">
              <div className="flex items-center justify-between px-2 pt-1">
                <TabsList className="bg-white/[0.04] border border-white/10 rounded-full h-9 p-1">
                  <TabsTrigger value="embed" className="rounded-full data-[state=active]:bg-white/10 data-[state=active]:text-foreground px-4 text-xs">HTML / Embed</TabsTrigger>
                  <TabsTrigger value="react" className="rounded-full data-[state=active]:bg-white/10 data-[state=active]:text-foreground px-4 text-xs">React</TabsTrigger>
                  <TabsTrigger value="api" className="rounded-full data-[state=active]:bg-white/10 data-[state=active]:text-foreground px-4 text-xs">REST API</TabsTrigger>
                </TabsList>
                <div className="hidden gap-1.5 sm:flex">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
                </div>
              </div>

              {Object.entries(snippets).map(([key, { code }]) => (
                <TabsContent key={key} value={key} className="mt-2">
                  <div className="rounded-xl bg-[oklch(0.11_0.02_265)] p-5 font-mono text-[12.5px] leading-relaxed ring-1 ring-white/5">
                    <pre className="overflow-x-auto text-foreground/85">
                      <code dangerouslySetInnerHTML={{ __html: highlight(code) }} />
                    </pre>
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </Reveal>

        <Reveal delay={0.2}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
            {ecosystem.map((e, i) => (
              <motion.span
                key={e}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, type: "spring", stiffness: 140, damping: 20 }}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs text-foreground/80 backdrop-blur-md"
              >
                {e}
              </motion.span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
