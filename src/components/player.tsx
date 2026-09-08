'use client';

import type { ReactNode } from 'react';
import { MuteIcon, PlayIcon, SoundIcon } from './icons';

export const Player = ({
  playing,
  onToggle,
  silenced = false,
  silencedLabel = 'Sin voz',
  muted,
  onMuteToggle,
  children,
}: {
  readonly playing: boolean;
  readonly onToggle: () => void;
  /** The avatar articulates without sound. Shown as a struck-through speaker. */
  readonly silenced?: boolean;
  readonly silencedLabel?: string;
  /** Current app-wide mute. Omit `onMuteToggle` to hide the control entirely. */
  readonly muted?: boolean;
  /** Present means the learner can mute; absent hides the toggle (no `speechSynthesis`). */
  readonly onMuteToggle?: () => void;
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
    {onMuteToggle !== undefined ? (
      <button
        type="button"
        onClick={onMuteToggle}
        aria-pressed={muted}
        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        title={silenced && !muted ? silencedLabel : undefined}
        className="border-brand absolute top-4 right-4 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-4 bg-white/70 shadow-md"
      >
        {muted || silenced ? (
          <MuteIcon className="text-ink-soft h-6 w-6" />
        ) : (
          <SoundIcon className="text-brand h-6 w-6" />
        )}
      </button>
    ) : (
      silenced && (
        <span
          title={silencedLabel}
          className="text-ink-soft pointer-events-none absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/70 shadow-md"
        >
          <MuteIcon className="h-5 w-5" />
          <span className="sr-only">{silencedLabel}</span>
        </span>
      )
    )}
  </div>
);
