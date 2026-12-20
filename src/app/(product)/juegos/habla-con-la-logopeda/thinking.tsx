const DELAYS_MS = [0, 160, 320];

export const ThinkingDots = () => (
  <span aria-hidden="true" className="inline-flex items-center gap-[0.3em]">
    {DELAYS_MS.map((delay) => (
      <span
        key={delay}
        style={{ animationDelay: `${delay}ms` }}
        className="h-[0.5em] w-[0.5em] rounded-full bg-brand motion-safe:animate-bounce"
      />
    ))}
  </span>
);

export const ThinkingBubble = ({ fontSize }: { readonly fontSize: number }) => (
  <div
    role="status"
    style={{ fontSize }}
    className="flex w-fit max-w-[85%] flex-wrap items-center gap-3 rounded-3xl rounded-bl-md bg-surface px-4 py-3 font-semibold text-ink shadow-md ring-2 ring-brand"
  >
    <ThinkingDots />
    <span>La logopeda está pensando…</span>
  </div>
);
