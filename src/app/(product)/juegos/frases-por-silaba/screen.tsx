'use client';

import { useEffect, useRef } from 'react';
import {
  recordDificultad,
  recordSilabaCompleted,
  recordSilabaOpened,
  recordVelocidad,
  useProgress,
} from '@/components/progress';
import { syllableIndexOf, syllableKey, syllableKeyAt } from '@/lib/application/progress';
import {
  answerPorSilaba,
  createPorSilaba,
  groupLabel,
  groupShortLabels,
  groupSound,
  nextPorSilaba,
  selectGroup,
} from '@/lib/application/games/frases/por-silaba';
import { phraseExaggeration, progressOf } from '@/lib/application/games/frases/shared';
import { PHRASE_CREDITS, SYLLABLE_GROUPS, type SyllableGroup } from '@/lib/domain/phrases';
import { soundTile } from '../shared/mouth-tile';
import { PictureBoard } from '../shared/picture-board';
import { RoundStage, useRoundPlayer, useSeededGame } from '../shared/round-player';
import {
  AnswerFeedback,
  FinishedPanel,
  SentenceChoices,
  SentenceGameLayout,
} from '../shared/sentence-game';
import { SettingsPanel } from '../shared/settings-panel';

const CORRECT_ADVANCE_MS = 1600;
// A miss stays up longer: the learner reads which sentence it really was before moving on.
const WRONG_ADVANCE_MS = 2800;
const GAME_SLUG = 'frases-por-silaba' as const;
const SHORT_LABELS = groupShortLabels(SYLLABLE_GROUPS);

const TILES = SYLLABLE_GROUPS.map((group, index) => ({
  id: index,
  label: SHORT_LABELS[index] ?? '',
  name: `Sonido ${groupLabel(group)}`,
  ...soundTile(groupSound(group)),
}));

export const PorSilabaScreen = () => {
  const progress = useProgress();
  const settings = progress.ajustes[GAME_SLUG];
  const [game, setGame, seeded] = useSeededGame((rng) =>
    createPorSilaba(rng, {
      group: syllableIndexOf(progress.silabas.current),
      difficultyOffset: settings.dificultad,
    }),
  );
  const group = SYLLABLE_GROUPS[game.group] as SyllableGroup;
  const player = useRoundPlayer(game.round, game.round.target, {
    exaggeration: phraseExaggeration(
      progressOf(game.group, SYLLABLE_GROUPS.length),
      game.difficultyOffset,
    ),
    difficultyOffset: game.difficultyOffset,
    initialSpeed: settings.velocidad,
    onSpeedChange: (value) => recordVelocidad(GAME_SLUG, value),
  });
  const previousGroup = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!seeded) return;
    if (previousGroup.current === undefined) {
      previousGroup.current = game.group;
      return;
    }
    if (previousGroup.current !== game.group) {
      previousGroup.current = game.group;
      recordSilabaOpened(syllableKeyAt(game.group));
    }
  }, [seeded, game.group]);

  useEffect(() => {
    if (game.phase === 'playing') return;
    const delay = game.phase === 'correct' ? CORRECT_ADVANCE_MS : WRONG_ADVANCE_MS;
    const timer = setTimeout(() => setGame((current) => nextPorSilaba(current)), delay);
    return () => clearTimeout(timer);
  }, [game.phase, game.round, setGame]);

  const choose = (sentence: string) => {
    if (game.phase !== 'playing') return;
    const next = answerPorSilaba(game, sentence);
    setGame(next);
    if (next.phase === 'correct' && next.pending.length === 0) {
      recordSilabaCompleted(syllableKey(group));
      if (game.group < SYLLABLE_GROUPS.length - 1) {
        recordSilabaOpened(syllableKeyAt(game.group + 1));
      }
    }
  };

  const recognised = group.sentences.length - game.pending.length;
  const sentenceNumber = Math.min(
    group.sentences.length,
    recognised + (game.phase === 'correct' ? 0 : 1),
  );

  return (
    <SentenceGameLayout
      title="Frases por sílaba"
      instruction="Mira la boca de la logopeda y elige la frase que dice."
      progress={{
        label: `Sonido ${game.group + 1} de ${SYLLABLE_GROUPS.length} · Frase ${sentenceNumber} de ${group.sentences.length}`,
        value: recognised,
        max: group.sentences.length,
      }}
      tip="Toca un sonido del tablero para practicar solo ese grupo de frases."
      credit={PHRASE_CREDITS.porSilaba}
      board={
        <PictureBoard
          title="Elige un sonido"
          caption="Mismo color, boca parecida."
          density="sounds"
          tiles={TILES}
          current={game.group}
          onSelect={(index) => {
            setGame((current) => selectGroup(current, index));
            recordSilabaOpened(syllableKeyAt(index));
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

      {game.finished ? (
        <div className="mt-8">
          <FinishedPanel
            message="Has practicado todos los sonidos."
            onRestart={() =>
              setGame((current) =>
                createPorSilaba(Math.random, { difficultyOffset: current.difficultyOffset }),
              )
            }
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
