'use client';

import { useEffect } from 'react';
import { CheckIcon } from '@/components/icons';
import {
  progressSnapshot,
  recordDificultad,
  recordTema,
  recordVelocidad,
  useProgress,
} from '@/components/progress';
import { rememberSentence, useRecentSentences } from '@/components/recent-sentences';
import {
  consumeGenerated,
  generatedPoolFor,
  notifyRound,
  useSentenceModel,
} from '@/components/sentence-model/store';
import { getThemeProgress, type TematicSlug } from '@/lib/application/progress';
import { withGenerated, type GeneratedPool } from '@/lib/application/games/frases/deal';
import {
  clearSlots,
  createOrdena,
  isPlaced,
  nextOrdena,
  placeAndCheck,
  slotMarks,
  tokenById,
  unplace,
  type OrdenaState,
  type WordRound,
} from '@/lib/application/games/frases/ordena';
import {
  LARGAS_THEME,
  phraseExaggeration,
  progressOf,
  type GameThemeId,
  type Rng,
} from '@/lib/application/games/frases/shared';
import { RoundStage, useRoundPlayer, useSeededGame } from './round-player';
import { FinishedPanel, SentenceGameLayout } from './sentence-game';
import { SentenceModelNotice } from './sentence-model-notice';
import { SettingsPanel } from './settings-panel';
import { ThemePicker, useGameTheme } from './theme-picker';

const CORRECT_ADVANCE_MS = 2400;
const CHIP_TINTS = ['bg-tile', 'bg-card-2', 'bg-card-3', 'bg-card-4'] as const;
const CHIP =
  'inline-flex min-h-14 min-w-14 items-center justify-center rounded-2xl px-4 py-2 text-xl font-bold shadow-sm transition';

type RoundsBuilder = (
  theme: GameThemeId,
  recent: readonly string[],
  rng: Rng,
  generated: GeneratedPool,
) => readonly WordRound[];

type GeneratedRoundsBuilder = (
  theme: GameThemeId,
  sentences: readonly string[],
  generated: readonly string[],
) => readonly WordRound[];

const Feedback = ({ game }: { readonly game: OrdenaState }) => {
  if (game.phase === 'correct')
    return (
      <p role="status" className="text-center text-lg font-bold text-correct-ink">
        ¡Muy bien! «{game.sentence}»
      </p>
    );
  if (game.phase === 'checked')
    return (
      <p role="status" className="text-center text-lg font-bold text-ink">
        {game.score} de {game.answer.length} palabras en su sitio. Las verdes ya están bien: coloca
        las demás.
      </p>
    );
  return null;
};

const Slots = ({
  game,
  onRemove,
}: {
  readonly game: OrdenaState;
  readonly onRemove: (slot: number) => void;
}) => {
  const marks = slotMarks(game);
  return (
    <ol
      aria-label="Tu frase"
      className="flex min-h-24 flex-wrap items-center justify-center gap-2 rounded-3xl border-2 border-edge bg-surface p-4 shadow-md"
    >
      {game.slots.map((id, slot) => {
        const word = id === undefined ? undefined : tokenById(game, id)?.text;
        const locked = game.locked.includes(slot);
        if (word === undefined)
          return (
            <li
              key={slot}
              aria-label={`Hueco ${slot + 1}, vacío`}
              className="h-14 w-16 rounded-2xl border-2 border-dashed border-edge bg-panel"
            />
          );
        return (
          <li key={slot}>
            <button
              type="button"
              onClick={() => onRemove(slot)}
              disabled={locked}
              aria-label={locked ? `${word}, bien colocada` : `Quitar ${word}`}
              className={`${CHIP} ${
                locked && marks[slot]
                  ? 'gap-1 border-2 border-correct-edge bg-correct text-correct-ink'
                  : 'cursor-pointer border-2 border-brand bg-surface text-ink hover:-translate-y-0.5'
              }`}
            >
              {locked && <CheckIcon className="h-4 w-4" />}
              {word}
            </button>
          </li>
        );
      })}
    </ol>
  );
};

const Pile = ({
  game,
  locked,
  onPlace,
}: {
  readonly game: OrdenaState;
  readonly locked: boolean;
  readonly onPlace: (id: number) => void;
}) => (
  <ul aria-label="Palabras" className="flex min-h-14 flex-wrap justify-center gap-3">
    {game.shuffled.map((token, index) =>
      isPlaced(game, token.id) ? null : (
        <li key={token.id}>
          <button
            type="button"
            onClick={() => onPlace(token.id)}
            disabled={locked || game.phase === 'correct'}
            className={`${CHIP} ${CHIP_TINTS[index % CHIP_TINTS.length]} text-ink ${
              locked
                ? 'cursor-not-allowed opacity-55'
                : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-lg'
            }`}
          >
            {token.text}
          </button>
        </li>
      ),
    )}
  </ul>
);

export const WordOrderGame = ({
  buildRounds,
  buildGeneratedRounds,
  game: gameSlug,
  title,
  instruction,
  tip,
  credit,
  finishedMessage,
}: {
  readonly buildRounds: RoundsBuilder;
  readonly buildGeneratedRounds: GeneratedRoundsBuilder;
  readonly game: TematicSlug;
  readonly title: string;
  readonly instruction: string;
  readonly tip: string;
  readonly credit: string;
  readonly finishedMessage: string;
}) => {
  const progress = useProgress();
  const settings = progress.ajustes[gameSlug];
  const recent = useRecentSentences();
  const [theme, chooseTheme] = useGameTheme(gameSlug, progress.ultimoTema[gameSlug]);
  const model = useSentenceModel(theme);
  const [game, setGame, seeded] = useSeededGame((rng) =>
    createOrdena(rng, {
      theme,
      recent,
      rounds: buildRounds(theme, recent, rng, generatedPoolFor(theme)),
      level: getThemeProgress(progress, gameSlug, theme).level,
      difficultyOffset: settings.dificultad,
    }),
  );
  const player = useRoundPlayer(game.answer, game.sentence, {
    exaggeration: phraseExaggeration(
      progressOf(game.level - 1, game.rounds.length),
      game.difficultyOffset,
    ),
    difficultyOffset: game.difficultyOffset,
    initialSpeed: settings.velocidad,
    onSpeedChange: (value) => recordVelocidad(gameSlug, value),
  });

  const startSession = (rng: Rng, themeId: GameThemeId, difficultyOffset: number) =>
    createOrdena(rng, {
      theme: themeId,
      difficultyOffset,
      rounds: buildRounds(themeId, recent, rng, generatedPoolFor(themeId)),
      level: getThemeProgress(progressSnapshot(), gameSlug, themeId).level,
    });

  useEffect(() => {
    if (!seeded) return;
    rememberSentence(game.sentence);
  }, [seeded, game.sentence]);

  useEffect(() => {
    if (!seeded) return;
    notifyRound(game.theme);
  }, [seeded, game.theme, game.sentence]);

  useEffect(() => {
    if (!seeded) return;
    const used = game.rounds
      .filter((round) => round.source === 'ai')
      .map((round) => round.sentence);
    if (used.length > 0) consumeGenerated(game.theme, used);
  }, [seeded, game.theme, game.rounds]);

  useEffect(() => {
    if (!seeded || game.theme === LARGAS_THEME || model.ready.length === 0) return;
    setGame((current) => {
      if (current.theme !== game.theme) return current;
      const upcoming = current.rounds.slice(current.level);
      if (upcoming.length === 0 || upcoming.some((round) => round.source === 'ai')) return current;
      const fresh = buildGeneratedRounds(
        game.theme,
        model.ready.slice(0, upcoming.length),
        model.generated,
      );
      if (fresh.length === 0) return current;
      const rounds = withGenerated(current.rounds, current.level, fresh);
      return rounds === current.rounds ? current : { ...current, rounds };
    });
  }, [seeded, game.theme, model.ready, model.generated, buildGeneratedRounds, setGame]);

  useEffect(() => {
    if (!seeded) return;
    if (model.mode !== 'prepared') return;
    setGame((current) =>
      current.theme === LARGAS_THEME || !current.rounds.some((round) => round.source === 'ai')
        ? current
        : createOrdena(Math.random, {
            theme: current.theme,
            difficultyOffset: current.difficultyOffset,
            rounds: buildRounds(
              current.theme,
              recent,
              Math.random,
              generatedPoolFor(current.theme),
            ),
            level: getThemeProgress(progress, gameSlug, current.theme).level,
          }),
    );
  }, [seeded, model.mode, recent, progress, buildRounds, gameSlug, setGame]);

  useEffect(() => {
    if (game.phase !== 'correct' || game.finished) return;
    const timer = setTimeout(
      () => setGame((current) => nextOrdena(current, Math.random)),
      CORRECT_ADVANCE_MS,
    );
    return () => clearTimeout(timer);
  }, [game.phase, game.finished, game.answer, setGame]);

  const hasLoose = game.slots.some((id, slot) => id !== undefined && !game.locked.includes(slot));

  const placeWord = (id: number) => {
    if (game.phase === 'correct') return;
    const next = placeAndCheck(game, id);
    setGame(next);
    if (next.phase === 'correct') {
      recordTema(gameSlug, game.theme, game.level, true);
    }
  };

  const source = game.rounds[game.level - 1]?.source ?? 'prepared';
  const passed = Math.min(game.rounds.length, game.level - 1 + (game.phase === 'correct' ? 1 : 0));

  return (
    <SentenceGameLayout
      title={title}
      instruction={instruction}
      progress={{
        label: `Frase ${game.level} de ${game.rounds.length}`,
        value: passed,
        max: game.rounds.length,
      }}
      tip={tip}
      credit={game.theme === LARGAS_THEME ? credit : undefined}
      notice={
        game.theme === LARGAS_THEME ? undefined : (
          <SentenceModelNotice view={model} source={source} />
        )
      }
      board={
        <ThemePicker
          current={game.theme}
          onSelect={(next) => {
            chooseTheme(next);
            setGame(startSession(Math.random, next, game.difficultyOffset));
          }}
        />
      }
      settings={
        <SettingsPanel
          genero="mujer"
          velocidad={player.velocidad}
          onVelocidadChange={player.setVelocidad}
          dificultad={game.difficultyOffset}
          onDificultadChange={(value) => {
            setGame((current) => ({ ...current, difficultyOffset: value }));
            recordDificultad(gameSlug, value);
          }}
        />
      }
    >
      <RoundStage
        player={player}
        silencedLabel="Ahora mismo no hay voz para esta frase"
        lockedHint="Para ordenar las palabras, primero mira a la logopeda."
      />

      <div className="mt-8 flex flex-col gap-6">
        <Slots game={game} onRemove={(slot) => setGame((current) => unplace(current, slot))} />
        <Feedback game={game} />

        {game.finished ? (
          <FinishedPanel
            message={finishedMessage}
            actionLabel="Otra ronda"
            onRestart={() => setGame(startSession(Math.random, game.theme, game.difficultyOffset))}
          />
        ) : (
          <>
            <Pile game={game} locked={!player.revealed} onPlace={(id) => placeWord(id)} />
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setGame((current) => clearSlots(current))}
                disabled={!hasLoose || game.phase === 'correct'}
                className="cursor-pointer rounded-full bg-surface px-6 py-3 text-base font-semibold text-ink shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Borrar
              </button>
            </div>
          </>
        )}
      </div>
    </SentenceGameLayout>
  );
};
