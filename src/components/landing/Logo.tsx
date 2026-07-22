export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative grid h-8 w-8 place-items-center rounded-xl border border-white/15 bg-white/[0.06]">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-foreground" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
      </div>
      <span className="text-[15px] font-bold tracking-tight text-foreground">plyrxio</span>
    </div>
  );
}
