import { Logo } from "./Logo";
import { Github, Twitter } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative border-t border-white/5 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-8">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} OmniPlayer AI
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <a href="#developers" className="transition hover:text-foreground">Embed</a>
          <a href="/player-preview" className="transition hover:text-foreground">Try it</a>
          <a
            href="https://twitter.com"
            aria-label="Twitter"
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.03] transition hover:bg-white/10 hover:text-foreground"
          >
            <Twitter className="h-3.5 w-3.5" />
          </a>
          <a
            href="https://github.com"
            aria-label="GitHub"
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.03] transition hover:bg-white/10 hover:text-foreground"
          >
            <Github className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
