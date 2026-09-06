export const Wordmark = () => (
  <div className="flex items-center gap-2 px-2">
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
      <rect x={2} y={2} width={28} height={28} rx={9} fill="var(--color-brand)" />
      <path d="M12 12h-3v8h3l5 4V8l-5 4Z" fill="#fff" />
      <path
        d="M20 12.5c1.2 1 1.9 2.2 1.9 3.5s-.7 2.5-1.9 3.5M22.8 9.5c2.1 1.8 3.3 4 3.3 6.5s-1.2 4.7-3.3 6.5"
        stroke="#fff"
        strokeWidth={1.8}
        strokeLinecap="round"
        fill="none"
      />
    </svg>
    <span className="text-xl font-bold text-ink">Vilabia</span>
  </div>
);
