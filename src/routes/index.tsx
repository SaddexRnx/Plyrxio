import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Shield, Code2 } from "lucide-react";
import { Logo } from "@/components/landing/Logo";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Plyrxio — Free 24h Trial · AI Media Player" },
      {
        name: "description",
        content:
          "Sign up for a free 24-hour trial and embed the Plyrxio AI media player on any website. Bring your own OpenRouter or OpenAI-compatible key.",
      },
      { property: "og:title", content: "Plyrxio — Embed the AI media player" },
      {
        property: "og:description",
        content:
          "Sign up for a free 24-hour trial and get a personal encrypted embed link for the Plyrxio AI player.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-[oklch(0.11_0_0)] text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Link
            to="/docs"
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 hover:bg-white/10"
          >
            Docs
          </Link>
          <Link
            to="/auth"
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 hover:bg-white/10"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pt-16 pb-24 text-center sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
          <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
            Beta
          </span>
          <Sparkles className="h-3.5 w-3.5" /> 24-hour free trial · no card · bring your own AI key
        </span>

        <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">
          Embed an AI media player <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            on any website.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base text-white/60 sm:text-lg">
          Sign up, get a personal encrypted embed link, and plug it into your site. Bring your own
          OpenRouter or OpenAI-compatible key for transcription, translation, summaries, and voice
          chat.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-white/90"
          >
            Start free trial <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/auth"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-medium text-white/90 hover:bg-white/10"
          >
            Sign in
          </Link>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Shield,
              title: "Encrypted trial key",
              body: "Your embed link is signed & encrypted. Revoke by expiry — 24h.",
            },
            {
              icon: Code2,
              title: "One-line iframe",
              body: "Paste the snippet into any site, framework, or CMS.",
            },
            {
              icon: Sparkles,
              title: "Your AI, your bill",
              body: "Add an OpenRouter free key or any OpenAI-compatible endpoint from your dashboard.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-left"
            >
              <f.icon className="h-5 w-5 text-white/80" />
              <h2 className="mt-3 text-sm font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-white/70">{f.body}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-white/70">
        <div>© {new Date().getFullYear()} Plyrxio · Public Beta</div>
        <nav className="mt-2 flex justify-center gap-4">
          <Link to="/legal/terms" className="hover:text-white/70">
            Terms
          </Link>
          <Link to="/legal/privacy" className="hover:text-white/70">
            Privacy
          </Link>
          <Link to="/legal/dmca" className="hover:text-white/70">
            DMCA
          </Link>
          <Link to="/docs" className="hover:text-white/70">
            Docs
          </Link>
        </nav>
      </footer>
    </div>
  );
}
