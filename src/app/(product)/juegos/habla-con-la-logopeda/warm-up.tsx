'use client';

import { useEffect, useRef, useState } from 'react';
import { useArticulation } from '@/components/articulation';
import { CLOSE_UP, Face } from '@/components/face';
import { WARM_UP_WORDS } from '@/lib/application/games/conversacion/session';
import { SMILE_SHAPE } from '@/lib/domain/mouth';

const WORD_MS = 2800;
const WARM_UP_SPEED = 0.8;

export const WarmUp = ({ active }: { readonly active: boolean }) => {
  const [index, setIndex] = useState(0);
  const word = WARM_UP_WORDS[index % WARM_UP_WORDS.length]!;
  const articulation = useArticulation(word, { speed: WARM_UP_SPEED, idleShape: SMILE_SHAPE });

  const controls = useRef(articulation);
  useEffect(() => {
    controls.current = articulation;
  });
  useEffect(() => {
    if (!active) return;
    const speak = setTimeout(() => {
      controls.current.reset();
      controls.current.play();
    }, 400);
    const next = setTimeout(() => setIndex((current) => current + 1), WORD_MS);
    return () => {
      clearTimeout(speak);
      clearTimeout(next);
    };
  }, [active, index]);

  return (
    <div className="relative aspect-square overflow-hidden bg-[radial-gradient(125%_125%_at_50%_16%,var(--color-stage),var(--color-stage-edge))]">
      <Face
        shape={articulation.shape}
        alive
        speaking={articulation.playing}
        crop={CLOSE_UP}
        className="h-full w-full"
      />
      {active && (
        <p className="absolute inset-x-0 bottom-3 mx-auto flex w-fit items-baseline gap-2 rounded-full bg-surface px-6 py-2 text-ink shadow-lg ring-2 ring-brand">
          <span className="text-sm font-medium text-ink-soft">Estoy diciendo</span>
          <span className="text-2xl font-black">{word}</span>
        </p>
      )}
    </div>
  );
};
