'use client';

import { useEffect } from 'react';
import {
  progressSnapshot,
  recordDificultad,
  recordTema,
  recordVelocidad,
  useProgress,
} from '@/components/progress';
import {
  consumeGenerated,
  generatedPoolFor,
  notifyRound,
  useSentenceModel,
} from '@/components/sentence-model/store';
import { rememberSentence, useRecentSentences } from '@/components/recent-sentences';
import { getThemeProgress } from '@/lib/application/progress';
import { withGenerated } from '@/lib/application/games/frases/deal';
import {
  answerQueFrase,
  createQueFrase,
  nextQueFrase,
} from '@/lib/application/games/frases/que-frase';
import {
  LARGAS_THEME,
  phraseExaggeration,
  progressOf,
  type GameThemeId,
  type Rng,
} from '@/lib/application/games/frases/shared';
import { PHRASE_CREDITS } from '@/lib/domain/phrases';
import { RoundStage, useRoundPlayer, useSeededGame } from '../shared/round-player';
import {
  AnswerFeedback,
  FinishedPanel,
  SentenceChoices,
  SentenceGameLayout,
} from '../shared/sentence-game';
import { SentenceModelNotice } from '../shared/sentence-model-notice';
import { SettingsPanel } from '../shared/settings-panel';
import { ThemePicker, useGameTheme } from '../shared/theme-picker';

const CORRECT_ADVANCE_MS = 1600;
// A miss stays up longer: the learner reads which sentence it really was before the retry.
const WRONG_ADVANCE_MS = 2800;
const GAME_SLUG = 'que-frase-dijo' as const;

export const QueFraseScreen = () => {
  const progress = useProgress();
  const settings = progress.ajustes[GAME_SLUG];
  const recent = useRecentSentences();
  const [theme, chooseTheme] = useGameTheme(GAME_SLUG, progress.ultimoTema[GAME_SLUG]);
  const model = useSentenceModel(theme);
  const [game, setGame, seeded] = useSeededGame((rng) =>
    createQueFrase(rng, {
      theme,
      recent,
      generated: generatedPoolFor(theme),
      level: getThemeProgress(progress, GAME_SLUG, theme).level,
      difficultyOffset: settings.dificultad,
    }),
  );
  const player = useRoundPlayer(game.round, game.round.target, {
    exaggeration: phraseExaggeration(
      progressOf(game.level - 1, game.rounds.length),
      game.difficultyOffset,
    ),
    difficultyOffset: game.difficultyOffset,
    initialSpeed: settings.velocidad,
    onSpeedChange: (value) => recordVelocidad(GAME_SLUG, value),
  });

  const startSession = (rng: Rng, themeId: GameThemeId, difficultyOffset: number) =>
    createQueFrase(rng, {
      theme: themeId,
      difficultyOffset,
      recent,
      generated: generatedPoolFor(themeId),
      level: getThemeProgress(progressSnapshot(), GAME_SLUG, themeId).level,
    });

  useEffect(() => {
    if (!seeded) return;
    rememberSentence(game.round.target);
  }, [seeded, game.round.target]);

  useEffect(() => {
    if (!seeded) return;
    notifyRound(game.theme);
  }, [seeded, game.theme, game.round.target]);

  useEffect(() => {
    if (!seeded) return;
    const used = game.rounds
      .filter((round) => round.source === 'ai')
      .map((round) => round.sentence);
    if (used.length > 0) consumeGenerated(game.theme, used);
  }, [seeded, game.theme, game.rounds]);

  useEffect(() => {
    if (!seeded) return;
    setGame((current) =>
      current.generated === model.generated ? current : { ...current, generated: model.generated },
    );
  }, [seeded, model.generated, setGame]);

  useEffect(() => {
    if (!seeded || game.theme === LARGAS_THEME || model.ready.length === 0) return;
    setGame((current) => {
      if (current.theme !== game.theme) return current;
      const upcoming = current.rounds.slice(current.level);
      if (upcoming.length === 0 || upcoming.some((round) => round.source === 'ai')) return current;
      const fresh = model.ready
        .slice(0, upcoming.length)
        .map((sentence) => ({ sentence, source: 'ai' as const }));
      if (fresh.length === 0) return current;
      const rounds = withGenerated(current.rounds, current.level, fresh);
      return rounds === current.rounds ? current : { ...current, rounds };
    });
  }, [seeded, game.theme, model.ready, setGame]);

  useEffect(() => {
    if (!seeded) return;
    if (model.mode !== 'prepared') return;
    setGame((current) =>
      current.theme === LARGAS_THEME || !current.rounds.some((round) => round.source === 'ai')
        ? current
        : createQueFrase(Math.random, {
            theme: current.theme,
            difficultyOffset: current.difficultyOffset,
            recent,
            generated: generatedPoolFor(current.theme),
            level: getThemeProgress(progress, GAME_SLUG, current.theme).level,
          }),
    );
  }, [seeded, model.mode, recent, progress, setGame]);

  useEffect(() => {
    if (game.phase === 'playing') return;
    const delay = game.phase === 'correct' ? CORRECT_ADVANCE_MS : WRONG_ADVANCE_MS;
    const timer = setTimeout(() => setGame((current) => nextQueFrase(current, Math.random)), delay);
    return () => clearTimeout(timer);
  }, [game.phase, game.round, setGame]);

  const done = game.finished && game.phase === 'correct';

  const source = game.rounds[game.level - 1]?.source ?? 'prepared';

  const passed = done ? game.rounds.length : game.level - 1;

  const choose = (sentence: string) => {
    if (game.phase !== 'playing') return;
    const next = answerQueFrase(game, sentence);
    setGame(next);
    if (next.phase === 'correct') {
      recordTema(GAME_SLUG, game.theme, game.level, true);
    }
  };

  return (
    <SentenceGameLayout
      title="¿Qué frase dijo?"
      instruction="Mira la boca de la logopeda y elige la frase que dice."
      progress={{
        label: `Frase ${game.level} de ${game.rounds.length}`,
        value: passed,
        max: game.rounds.length,
      }}
      tip={
        game.theme === LARGAS_THEME
          ? 'Las frases se parecen mucho: fíjate en la palabra que cambia.'
          : 'Ya sabes de qué tema habla: úsalo como pista.'
      }
      credit={game.theme === LARGAS_THEME ? PHRASE_CREDITS.encuentraFrase : undefined}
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
            recordDificultad(GAME_SLUG, value);
          }}
        />
      }
    >
      <RoundStage
        player={player}
        silencedLabel="Ahora mismo no hay voz para esta frase"
        lockedHint="Para elegir una frase, primero mira a la logopeda."
      />
      {done ? (
        <div className="mt-8">
          <FinishedPanel
            message="Has terminado esta ronda."
            actionLabel="Otra ronda"
            onRestart={() => setGame(startSession(Math.random, game.theme, game.difficultyOffset))}
          />
        </div>
      ) : (
        <>
          <AnswerFeedback phase={game.phase} />
          <SentenceChoices
            round={game.round}
            phase={game.phase}
            pick={game.pick}
            revealed={player.revealed}
            onPick={(sentence) => choose(sentence)}
          />
        </>
      )}
    </SentenceGameLayout>
  );
};
