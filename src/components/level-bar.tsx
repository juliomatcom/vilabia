'use client';

import { useEffect, useRef, useState } from 'react';

export type LevelBarProps = {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly name: string;
};

export const LevelBar = ({ label, value, max, name }: LevelBarProps) => {
  const [ready, setReady] = useState(false);
  const [shine, setShine] = useState(0);
  const previous = useRef(value);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (value > previous.current && ready) setShine((current) => current + 1);
    previous.current = value;
  }, [value, ready]);

  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const clamped = Number.isFinite(value) ? Math.min(safeMax, Math.max(0, value)) : 0;
  const percent = safeMax === 0 ? 0 : (clamped / safeMax) * 100;

  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 text-left">
      <span className="text-sm font-semibold text-ink">{label}</span>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        aria-valuetext={label}
        className="h-4 w-full overflow-hidden rounded-full bg-white shadow-inner ring-1 ring-black/15"
      >
        <div
          className={`relative h-full rounded-full bg-[oklch(from_var(--game)_0.64_0.17_h)] ${
            ready
              ? 'motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out'
              : ''
          }`}
          style={{ width: `${percent}%` }}
        >
          {shine > 0 && (
            <span
              key={shine}
              className="absolute inset-y-0 left-0 hidden w-1/2 -skew-x-12 bg-white/50 motion-safe:block motion-safe:animate-[level-bar-shine_600ms_ease-out]"
            />
          )}
        </div>
      </div>
    </div>
  );
};
