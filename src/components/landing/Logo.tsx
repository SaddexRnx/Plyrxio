export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 100 100" className="h-7 w-7 text-foreground" aria-hidden="true">
        <path d="M27 8L79 38L27 68Z" fill="currentColor" />
        <rect x="14" y="77" width="44" height="13" rx="0" fill="#8f8f8f" />
        <rect x="65" y="77" width="21" height="13" rx="0" fill="currentColor" />
      </svg>
      <span className="text-[15px] font-bold tracking-tight text-foreground">plyrxio</span>
    </div>
  );
}
