'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useArticulation } from '@/components/articulation';
import { Face } from '@/components/face';
import { MicIcon, RefreshIcon } from '@/components/icons';
import {
  answer,
  createGame,
  redraw,
  setDifficultyOffset,
  type GameState,
} from '@/lib/games/adivina/game';
import { DIFFICULTY_RANGE, levelExaggeration } from '@/lib/games/adivina/level';
import { SMILE_SHAPE } from '@/lib/mouth';
import { Player } from '@/components/player';
import { useMuted } from '@/components/voice';
import { SettingsPanel } from './settings-panel';
import { WordCard, type CardState } from './word-card';

const ANSWER_ADVANCE_MS = 1400;
const NATURAL_SPEED = 1;

const cardStateFor = (game: GameState, word: string): CardState => {
  if (game.phase === 'playing') return 'idle';
  if (word === game.round.target) return 'correct';
  if (word === game.pick) return 'wrong';
  return 'idle';
};

const noSubscription = () => () => {};

// The first round must render identically on the server and on the client's hydration
// pass, so it can't come from Math.random. useSyncExternalStore is the sanctioned way to
// read a value that legitimately differs between the two without a hydration mismatch.
const useHasMounted = (): boolean =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

export const AdivinaScreen = () => {
  const hasMounted = useHasMounted();
  const [game, setGame] = useState<GameState>(() => createGame(() => 0));
  const [seeded, setSeeded] = useState(false);
  const [trackedRound, setTrackedRound] = useState(game.round);
  const [velocidad, setVelocidad] = useState(NATURAL_SPEED);

  if (hasMounted && !seeded) {
    setSeeded(true);
    setGame(createGame());
  }

  const roundChanged = trackedRound !== game.round;
  if (roundChanged) {
    setTrackedRound(game.round);
    setVelocidad(NATURAL_SPEED);
  }

  const [muted, setMuted] = useMuted();
  // Fractional utterance volume is silent in Chrome, so DIFICULTAD gates the voice rather
  // than fading it: audible up to Media, off at Difícil.
  const voiceOff = muted || game.difficultyOffset >= DIFFICULTY_RANGE.hardest;

  const articulation = useArticulation(game.round.target, {
    speed: velocidad,
    exaggeration: levelExaggeration(game.level),
    idleShape: SMILE_SHAPE,
    voice: { enabled: !voiceOff },
  });

  if (roundChanged) articulation.reset();

  useEffect(() => {
    if (game.phase === 'playing') return;
    const timer = setTimeout(() => setGame((current) => redraw(current)), ANSWER_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [game.phase, game.round]);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <h1 className="text-center text-2xl font-bold tracking-wide text-ink uppercase">
        ¡Adivina la palabra!
      </h1>

      <div className="flex w-full items-start gap-6">
        <div className="flex-1">
          <Player
            playing={articulation.playing}
            onToggle={() => (articulation.playing ? articulation.pause() : articulation.play())}
            silenced={articulation.silenced}
            silencedLabel="Ahora mismo no hay voz para esta palabra"
            muted={muted}
            onMuteToggle={articulation.voice.supported ? () => setMuted(!muted) : undefined}
          >
            <div className="overflow-hidden rounded-4xl bg-surface p-6 shadow-sm">
              <Face
                shape={articulation.shape}
                alive
                speaking={articulation.playing}
                label={articulation.label}
                className="mx-auto h-72 w-auto"
              />
            </div>
          </Player>

          <div className="relative mt-8 flex items-start gap-4">
            {game.round.options.map((word) => (
              <WordCard
                key={word}
                word={word}
                state={cardStateFor(game, word)}
                disabled={game.phase !== 'playing'}
                onSelect={() => setGame((current) => answer(current, word))}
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
          velocidad={velocidad}
          onVelocidadChange={setVelocidad}
          dificultad={game.difficultyOffset}
          onDificultadChange={(value) => setGame((current) => setDifficultyOffset(current, value))}
        />
      </div>

      <button
        type="button"
        className="mx-auto flex items-center gap-2 rounded-full bg-surface px-6 py-3 text-sm font-semibold text-ink shadow-sm"
      >
        <MicIcon />
        Hablar palabra
      </button>

      <p className="mt-auto text-right text-sm font-semibold text-ink">Nivel: {game.level}</p>
    </div>
  );
};
