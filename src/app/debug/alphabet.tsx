'use client';

import { memo } from 'react';
import type { ShapeTable, Sound } from '@/lib/mouth';
import { ALPHABET, VISEME_NAME_ES, VISEME_OF } from '@/lib/viseme';
import { ParametricMouth } from '@/components/parametric-mouth';
import { soundLabel } from './tuner';

const AlphabetPanel = ({
  shapes,
  held,
  onHold,
}: {
  shapes: ShapeTable;
  held: Sound | undefined;
  onHold: (sound: Sound) => void;
}) => (
  <section className="flex flex-col gap-3 rounded border border-current/15 p-4">
    <header className="flex flex-col gap-1">
      <h2 className="text-base font-semibold">Alfabeto</h2>
      <p className="text-sm opacity-70">
        Cada letra con la forma de boca de su sonido, como en la lámina de logopedia. Pulsa un
        sonido para ver su forma quieta arriba; pulsa Hablar para volver a la palabra.
      </p>
    </header>
    <ul aria-label="Alfabeto" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {ALPHABET.map(({ letter, sounds, note }) => {
        const shown: readonly Sound[] = sounds.length === 0 ? ['REST'] : sounds;
        return (
          <li key={letter} className="flex flex-col gap-1 rounded border border-current/15 p-2">
            <span className="text-lg font-semibold">
              {letter} {letter.length === 1 ? letter.toLowerCase() : ''}
            </span>
            <span className="flex flex-wrap gap-1">
              {shown.map((sound) => (
                <button
                  key={sound}
                  type="button"
                  aria-pressed={held === sound}
                  title={sound === 'REST' ? 'muda' : VISEME_NAME_ES[VISEME_OF[sound]]}
                  onClick={() => onHold(sound)}
                  className={`flex flex-col items-center rounded border px-1 py-0.5 font-mono text-xs ${
                    held === sound
                      ? 'border-current/40 bg-current/20 font-semibold'
                      : 'border-current/20 hover:bg-current/10'
                  }`}
                >
                  <ParametricMouth
                    shape={shapes[sound]}
                    viewBox="30 25 140 90"
                    className="h-20 w-32"
                  />
                  {sounds.length === 0 ? 'muda' : soundLabel(sound)}
                </button>
              ))}
            </span>
            {note !== undefined && <span className="text-[11px] opacity-60">{note}</span>}
          </li>
        );
      })}
    </ul>
  </section>
);

export const Alphabet = memo(AlphabetPanel);
