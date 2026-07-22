import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="relative border-t border-white/5 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 sm:flex-row sm:px-8">
        <Logo />
        <div className="flex items-center gap-5 text-xs text-muted-foreground">
          <a href="#developers" className="transition hover:text-foreground">Embed</a>
          <a href="/player-preview" className="transition hover:text-foreground">Try it</a>
          <span>© {new Date().getFullYear()} plyrxio</span>
        </div>
      </div>
    </footer>
  );
}
