'use client';

import type { ReactNode } from 'react';
import { MuteIcon, PlayIcon } from './icons';

export const Player = ({
  playing,
  onToggle,
  silenced = false,
  silencedLabel = 'Sin voz',
  children,
}: {
  readonly playing: boolean;
  readonly onToggle: () => void;
  /** The avatar articulates without sound. Shown as a struck-through speaker. */
  readonly silenced?: boolean;
  readonly silencedLabel?: string;
  readonly children: ReactNode;
}) => (
  <div className="relative">
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? 'Pausar' : 'Reproducir'}
      className="relative block min-h-72 w-full min-w-72 cursor-pointer text-left"
    >
      {children}
      <span
        aria-hidden="true"
        className={`border-brand pointer-events-none absolute top-4 left-4 flex h-14 w-14 items-center justify-center rounded-full border-4 bg-white/70 shadow-md transition-opacity duration-300 ${
          playing ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <PlayIcon className="text-brand h-6 w-6 translate-x-0.5" />
      </span>
    </button>
    {silenced && (
      <span
        title={silencedLabel}
        className="text-ink-soft pointer-events-none absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/70 shadow-md"
      >
        <MuteIcon className="h-5 w-5" />
        <span className="sr-only">{silencedLabel}</span>
      </span>
    )}
  </div>
);
