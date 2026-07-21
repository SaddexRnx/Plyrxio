export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="relative grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-[oklch(0.72_0.19_295)] via-[oklch(0.78_0.16_220)] to-[oklch(0.85_0.15_190)] shadow-[0_8px_24px_-8px_oklch(0.72_0.19_295/0.7)]">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-[oklch(0.13_0.02_265)]" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[oklch(0.85_0.15_190)] shadow-[0_0_10px_oklch(0.85_0.15_190)]" />
      </div>
      <span className="text-[15px] font-bold tracking-tight">
        Omni<span className="text-gradient">Player</span>
      </span>
    </div>
  );
}
