'use client';

import { useEffect } from 'react';
import { RefreshIcon } from '@/components/icons';
import { LevelBar } from '@/components/level-bar';
import {
  recordAdivina,
  recordDificultad,
  recordVelocidad,
  useProgress,
} from '@/components/progress';
import {
  answer,
  createGame,
  redraw,
  setDifficultyOffset,
  type GameState,
} from '@/lib/application/games/adivina/game';
import { MAX_LEVEL, levelExaggeration } from '@/lib/application/games/adivina/level';
import { adivinaPassed } from '@/lib/application/progress';
import { Tip } from '@/components/tip';
import { GameHeading } from '../shared/game-heading';
import { RoundStage, useRoundPlayer, useSeededGame } from '../shared/round-player';
import { SettingsPanel } from '../shared/settings-panel';
import { WordCard, type CardState } from '../shared/word-card';

const ANSWER_ADVANCE_MS = 1400;
const GAME_SLUG = 'adivina-la-palabra' as const;

const cardStateFor = (game: GameState, word: string): CardState => {
  if (game.phase === 'playing') return 'idle';
  if (word === game.round.target) return 'correct';
  if (word === game.pick) return 'wrong';
  return 'idle';
};

export const AdivinaScreen = () => {
  const progress = useProgress();
  const settings = progress.ajustes[GAME_SLUG];
  const [game, setGame] = useSeededGame((rng) =>
    createGame(rng, {
      level: progress.adivina.level,
      difficultyOffset: settings.dificultad,
    }),
  );
  const player = useRoundPlayer(game.round, game.round.target, {
    exaggeration: levelExaggeration(game.level),
    difficultyOffset: game.difficultyOffset,
    initialSpeed: settings.velocidad,
    onSpeedChange: (value) => recordVelocidad(GAME_SLUG, value),
  });
  const { revealed } = player;

  useEffect(() => {
    if (game.phase === 'playing') return;
    const timer = setTimeout(() => setGame((current) => redraw(current)), ANSWER_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [game.phase, game.round, setGame]);

  const choose = (word: string) => {
    if (game.phase !== 'playing') return;
    const next = answer(game, word);
    setGame(next);
    if (next.phase === 'correct') recordAdivina(game.level, true);
  };

  return (
    <div className="flex flex-1 flex-col gap-8">
      <GameHeading title="¡Adivina la palabra!" />

      <div className="flex w-full flex-col items-start gap-6 lg:flex-row">
        <div className="w-full lg:flex-1">
          <RoundStage
            player={player}
            silencedLabel="Ahora mismo no hay voz para esta palabra"
            lockedHint="Para elegir una palabra, primero mira a la logopeda."
          />

          <div className="relative mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {game.round.options.map((word, index) => (
              <WordCard
                key={word}
                word={word}
                state={cardStateFor(game, word)}
                tint={index}
                locked={!revealed}
                disabled={game.phase !== 'playing' || !revealed}
                onSelect={() => choose(word)}
              />
            ))}
            <button
              type="button"
              onClick={() => setGame((current) => redraw(current))}
              aria-label="Nuevas palabras"
              className="absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-ink shadow-sm"
            >
              <RefreshIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <SettingsPanel
          genero="mujer"
          velocidad={player.velocidad}
          onVelocidadChange={player.setVelocidad}
          dificultad={game.difficultyOffset}
          onDificultadChange={(value) => {
            setGame((current) => setDifficultyOffset(current, value));
            recordDificultad(GAME_SLUG, value);
          }}
        />
      </div>

      <div className="mt-auto">
        <LevelBar
          label={`Nivel ${game.level} de ${MAX_LEVEL}`}
          value={adivinaPassed(progress.adivina)}
          max={MAX_LEVEL}
          name="¡Adivina la palabra!"
        />
      </div>

      <Tip>Si te cuesta, activa el sonido con el botón del altavoz.</Tip>
    </div>
  );
};
