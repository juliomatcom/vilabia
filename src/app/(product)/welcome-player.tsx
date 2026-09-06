'use client';

import { useEffect, useEffectEvent } from 'react';
import Link from 'next/link';
import { Face } from '@/components/face';
import { Player } from '@/components/player';
import { useArticulation } from '@/components/articulation';
import { SMILE_SHAPE } from '@/lib/mouth';
import {
  ChatDotsIcon,
  ChildFaceIcon,
  ClockIcon,
  HearingAidIcon,
  SoundWaveIcon,
} from './hero-icons';

const GREETING = 'Hola, bienvenido';
const GREETING_WORDS = GREETING.split(' ');
const AUTOPLAY_DELAY_MS = 1000;

export const WelcomePlayer = () => {
  const articulation = useArticulation(GREETING, { idleShape: SMILE_SHAPE, speed: 1.25 });
  const playOnMount = useEffectEvent(() => articulation.play());

  useEffect(() => {
    const timer = setTimeout(playOnMount, AUTOPLAY_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const spokenWords = GREETING_WORDS.map((text, index) => ({
    text,
    span: articulation.wordSpans[index],
  })).filter(
    (word): word is { text: string; span: NonNullable<(typeof word)['span']> } =>
      word.span !== undefined && articulation.position >= word.span.startMs,
  );
  const showCaption = articulation.playing && spokenWords.length > 0;

  return (
    <div className="relative mb-10 rounded-[2.5rem] bg-hero px-10 pt-10 pb-8">
      <ClockIcon className="text-ink-soft absolute top-14 left-1/2 h-8 w-8 -translate-x-47.5" />
      <SoundWaveIcon className="text-ink-soft absolute top-1/2 left-1/2 h-9 w-9 -translate-x-27.5 -translate-y-1/2" />
      <HearingAidIcon className="text-ink-soft absolute top-8 left-1/2 h-9 w-9 -translate-x-12.5" />
      <ChildFaceIcon className="absolute top-8 left-1/2 h-9 w-9 translate-x-27.5" />
      <ChatDotsIcon className="absolute top-24 left-1/2 h-8 w-8 translate-x-42.5" />

      <div className="relative mx-auto w-72">
        <Player
          playing={articulation.playing}
          onToggle={() => (articulation.playing ? articulation.pause() : articulation.play())}
        >
          <div className="flex h-72 w-72 items-center justify-center">
            <Face
              shape={articulation.shape}
              speaking={articulation.playing}
              label={articulation.label}
              className="h-56 w-auto"
            />
          </div>
        </Player>
        {showCaption && (
          <p
            aria-live="polite"
            className="bg-surface text-ink pointer-events-none absolute top-1/2 left-[calc(100%-0.5rem)] w-36 -translate-y-1/2 rounded-2xl px-3 py-2 text-center text-sm font-semibold shadow-md"
          >
            {spokenWords.map((word) => word.text).join(' ')}
          </p>
        )}
      </div>

      <Link
        href="/juegos"
        className="bg-brand hover:bg-brand-deep absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full px-8 py-4 text-sm font-bold tracking-wide text-white uppercase shadow-md transition-colors"
      >
        ¡Empezar a practicar!
      </Link>
    </div>
  );
};
