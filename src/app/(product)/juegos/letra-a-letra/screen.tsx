'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { LevelBar } from '@/components/level-bar';
import {
  recordDificultad,
  recordPalabra,
  recordVelocidad,
  useProgress,
} from '@/components/progress';
import { phraseExaggeration, progressOf } from '@/lib/application/games/frases/shared';
import {
  DEFAULT_TOPIC,
  advance,
  createRound,
  hasMoreHints,
  hint,
  slotsOf,
  submit,
  wordOf,
  type Slot,
} from '@/lib/application/games/letras';
import { getPalabraProgress } from '@/lib/application/progress';
import { NUMBERS_TOPIC, TOPICS } from '@/lib/domain/words/topics';
import { GameColumns } from '../shared/game-columns';
import { GameHeading } from '../shared/game-heading';
import { PictureBoard } from '../shared/picture-board';
import { RoundStage, useRoundPlayer, useSeededGame } from '../shared/round-player';
import { FinishedPanel } from '../shared/sentence-game';
import { SettingsPanel } from '../shared/settings-panel';
import { TOPIC_ART } from './topic-art';

const ANSWER_ADVANCE_MS = 1800;
const GAME_SLUG = 'letra-a-letra' as const;
const TILES = TOPICS.map(({ id, label }) => ({ id, label, ...TOPIC_ART[id]! }));

const LONG_HINT = 10;

const wordsIn = (slots: readonly Slot[]): readonly (readonly Slot[])[] =>
  slots.reduce<readonly (readonly Slot[])[]>(
    (words, slot) =>
      slot.gap ? [...words, []] : [...words.slice(0, -1), [...words.at(-1)!, slot]],
    [[]],
  );

const Letters = ({ slots }: { readonly slots: readonly Slot[] }) => {
  const box = slots.length > LONG_HINT ? 'h-11 w-8 text-lg' : 'h-14 w-11 text-2xl';
  return (
    <p
      role="status"
      aria-label={`Pista: ${slots.map((slot) => (slot.gap ? ' ' : (slot.letter ?? '_'))).join(' ')}`}
      className="flex flex-wrap justify-center gap-x-5 gap-y-2"
    >
      {wordsIn(slots).map((word, at) => (
        <span key={at} aria-hidden="true" className="flex flex-wrap justify-center gap-1">
          {word.map((slot, letter) => (
            <span
              key={letter}
              className={`flex items-center justify-center rounded-lg border-b-4 border-ink bg-surface font-black text-ink uppercase shadow-sm ${box}`}
            >
              {slot.letter}
            </span>
          ))}
        </span>
      ))}
    </p>
  );
};

export const LetraALetraScreen = () => {
  const progress = useProgress();
  const settings = progress.ajustes[GAME_SLUG];
  const [round, setRound, seeded] = useSeededGame((rng) => {
    const topic = progress.palabras.ultimo ?? DEFAULT_TOPIC;
    return createRound(topic, rng, getPalabraProgress(progress, topic).level);
  });
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const word = wordOf(round);
  const total = round.topic.words.length;
  const player = useRoundPlayer(`${round.topic.id}:${round.index}:${word}`, word, {
    exaggeration: phraseExaggeration(progressOf(round.index, total), settings.dificultad),
    difficultyOffset: settings.dificultad,
    initialSpeed: settings.velocidad,
    onSpeedChange: (value) => recordVelocidad(GAME_SLUG, value),
  });
  const { revealed } = player;
  const solved = round.phase === 'correct';

  useEffect(() => {
    if (!solved || round.finished) return;
    const timer = setTimeout(() => {
      setDraft('');
      setRound(advance);
    }, ANSWER_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [solved, round.finished, round.index, setRound]);

  useEffect(() => {
    if (revealed && !solved) inputRef.current?.focus({ preventScroll: true });
  }, [revealed, solved]);

  const open = (topic: string) => {
    setDraft('');
    setRound(createRound(topic, Math.random, getPalabraProgress(progress, topic).level));
  };

  const answer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = submit(round, draft);
    if (next === round) return;
    setRound(next);
    if (next.phase === 'correct') recordPalabra(round.topic.id, round.index + 1);
    else inputRef.current?.select();
  };

  const slots = slotsOf(round);

  return (
    <div className="flex flex-1 flex-col gap-4">
      <GameHeading title="Letra a letra" />

      <GameColumns
        board={
          <PictureBoard
            title="Elige un tema"
            density="compact"
            tiles={TILES}
            current={seeded ? round.topic.id : undefined}
            onSelect={open}
          />
        }
        settings={
          <SettingsPanel
            genero="mujer"
            velocidad={player.velocidad}
            onVelocidadChange={player.setVelocidad}
            dificultad={settings.dificultad}
            onDificultadChange={(value) => recordDificultad(GAME_SLUG, value)}
          />
        }
      >
        {round.finished ? (
          <FinishedPanel
            message={`Has escrito las ${total} palabras de ${round.topic.label}.`}
            onRestart={() => setRound(createRound(round.topic.id, Math.random))}
          />
        ) : (
          <div className="flex w-full flex-col items-center gap-4">
            <div className="w-full">
              <RoundStage
                player={player}
                silencedLabel="Ahora mismo no hay voz para esta palabra"
                lockedHint="Para escribir la palabra, primero mira a la logopeda."
              />
            </div>

            {slots.length > 0 && <Letters slots={slots} />}

            <form onSubmit={answer} className="flex w-full max-w-lg flex-wrap justify-center gap-3">
              <input
                ref={inputRef}
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={
                  round.topic.id === NUMBERS_TOPIC ? 'Con letras o cifras' : 'Escribe la palabra'
                }
                aria-label="Escribe la palabra"
                maxLength={40}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={!revealed}
                readOnly={solved}
                className="min-w-0 basis-full rounded-full border border-edge bg-surface px-5 py-3 text-center text-xl text-ink shadow-sm focus:border-brand focus:outline-none disabled:opacity-60 sm:flex-1 sm:basis-0"
              />
              <button
                type="submit"
                disabled={!revealed || solved || draft.trim().length === 0}
                className="min-h-12 cursor-pointer rounded-full bg-brand px-6 py-3 text-base font-semibold tracking-wide text-white uppercase shadow-md hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
              >
                Comprobar
              </button>
              <button
                type="button"
                onClick={() => setRound(hint)}
                disabled={!revealed || solved || !hasMoreHints(round)}
                className="min-h-12 cursor-pointer rounded-full bg-ink px-6 py-3 text-base font-semibold tracking-wide text-surface uppercase shadow-md hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Pista
              </button>
            </form>

            {round.phase !== 'playing' && (
              <p
                role="status"
                className={`text-center text-lg font-bold ${solved ? 'text-correct-ink' : 'text-wrong-ink'}`}
              >
                {solved ? `¡Muy bien! Era «${word}».` : 'No es esa. Mírala otra vez.'}
              </p>
            )}
          </div>
        )}
      </GameColumns>

      <div className="mt-auto">
        <LevelBar
          label={`Palabra ${round.index + 1} de ${total} · ${round.topic.label}`}
          value={round.finished || solved ? round.index + 1 : round.index}
          max={total}
          name="Letra a letra"
        />
      </div>
    </div>
  );
};
