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
} from '@/lib/application/games/adivina/game';
import { DIFFICULTY_RANGE, levelExaggeration } from '@/lib/application/games/adivina/level';
import { SMILE_SHAPE } from '@/lib/domain/mouth';
import { Player } from '@/components/player';
import { Tip } from '@/components/tip';
import { useMuted } from '@/components/voice';
import { SettingsPanel } from './settings-panel';
import { WordCard, type CardState } from './word-card';

const ANSWER_ADVANCE_MS = 1400;
// Once the learner has played a round, every following round starts itself — clicking play
// on each one is pure friction. First round still waits for a click ("escucha a la logopeda").
const AUTOPLAY_DELAY_MS = 1000;
const NATURAL_SPEED = 1;
const GAME_AIR_OPACITY = 0.35;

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
  // Cards stay locked until the learner has played the word at least once this round.
  const [revealed, setRevealed] = useState(false);

  if (hasMounted && !seeded) {
    setSeeded(true);
    setGame(createGame());
  }

  // Armed by the learner's first manual play; from then on every new round starts itself.
  const [autoplayArmed, setAutoplayArmed] = useState(false);

  const roundChanged = trackedRound !== game.round;
  if (roundChanged) {
    setTrackedRound(game.round);
    setVelocidad(NATURAL_SPEED);
    setRevealed(false);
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

  const { play: playArticulation, playing } = articulation;
  useEffect(() => {
    if (!autoplayArmed || playing || revealed) return;
    const timer = setTimeout(() => {
      playArticulation();
      setRevealed(true);
    }, AUTOPLAY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [game.round, autoplayArmed, playing, revealed, playArticulation]);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <h1 className="text-center text-2xl font-bold tracking-wide text-ink uppercase">
        ¡Adivina la palabra!
      </h1>

      <div className="flex w-full flex-col items-start gap-6 lg:flex-row">
        <div className="w-full lg:flex-1">
          <Player
            playing={playing}
            onToggle={() => {
              if (playing) {
                articulation.pause();
                return;
              }
              setAutoplayArmed(true);
              playArticulation();
              setRevealed(true);
            }}
            silenced={articulation.silenced}
            silencedLabel="Ahora mismo no hay voz para esta palabra"
            muted={muted}
            onMuteToggle={articulation.voice.supported ? () => setMuted(!muted) : undefined}
          >
            <div className="overflow-hidden rounded-4xl border border-edge bg-[radial-gradient(125%_125%_at_50%_16%,var(--color-stage),var(--color-stage-edge))] px-6 pt-6 shadow-md">
              <Face
                shape={articulation.shape}
                airOpacity={GAME_AIR_OPACITY}
                alive
                speaking={playing}
                label={articulation.label}
                className="mx-auto h-64 w-auto drop-shadow-sm sm:h-80 lg:h-[22rem]"
              />
            </div>
          </Player>

          {!revealed && (
            <p className="mt-6 text-center text-sm font-medium text-ink-soft" role="status">
              Para elegir una palabra, primero escucha a la logopeda.
            </p>
          )}

          <div className="relative mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {game.round.options.map((word, index) => (
              <WordCard
                key={word}
                word={word}
                state={cardStateFor(game, word)}
                tint={index}
                locked={!revealed}
                disabled={game.phase !== 'playing' || !revealed}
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
        disabled
        aria-disabled="true"
        title="Disponible próximamente"
        className="mx-auto flex cursor-not-allowed items-center gap-2 rounded-full bg-surface px-6 py-3 text-sm font-semibold text-ink-soft/50 shadow-sm"
      >
        <MicIcon />
        Hablar palabra
      </button>

      <p className="mt-auto text-right text-sm font-semibold text-ink">Nivel: {game.level}</p>

      <Tip>Prueba sin sonido con el modo mudo para incrementar la dificultad.</Tip>
    </div>
  );
};
