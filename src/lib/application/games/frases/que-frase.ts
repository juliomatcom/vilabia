import { FIND_SENTENCES, type FindSentence } from '@/lib/domain/phrases';
import { toPhonemes } from '@/lib/domain/g2p';
import { toVisemeCodes, type Viseme } from '@/lib/domain/viseme';
import {
  dealSourced,
  EMPTY_SENTENCES,
  NO_GENERATED,
  type GeneratedPool,
  type SourcedSentence,
} from './deal';
import {
  choiceRound,
  DEFAULT_THEME,
  LARGAS_THEME,
  shuffle,
  themeSentences,
  wordCount,
  type ChoicePhase,
  type ChoiceRound,
  type GameThemeId,
  type Rng,
} from './shared';

const CLOSE_COUNT = 8;
const DISTRACTOR_COUNT = 3;

export type QueFraseState = {
  readonly theme: GameThemeId;
  readonly level: number;
  readonly rounds: readonly SourcedSentence[];
  readonly generated: readonly string[];
  readonly difficultyOffset: number;
  readonly round: ChoiceRound;
  readonly phase: ChoicePhase;
  readonly pick?: string;
  readonly finished: boolean;
};

const visemesOf = (sentence: string): readonly Viseme[] => toVisemeCodes(toPhonemes(sentence));

const sameVisemes = (a: readonly Viseme[], b: readonly Viseme[]): boolean =>
  a.length === b.length && a.every((viseme, index) => viseme === b[index]);

const unique = (items: readonly string[]): readonly string[] =>
  items.filter((item, index) => items.indexOf(item) === index);

const poolFor = (theme: GameThemeId): readonly string[] =>
  theme === LARGAS_THEME ? FIND_SENTENCES.map((entry) => entry.target) : themeSentences(theme);

const optionPool = (theme: GameThemeId, generated: readonly string[]): readonly string[] =>
  theme === LARGAS_THEME ? EMPTY_SENTENCES : unique([...themeSentences(theme), ...generated]);

export const distractorsFor = (
  target: string,
  pool: readonly string[],
  rng: Rng,
): readonly string[] => {
  const targetVisemes = visemesOf(target);
  const targetWords = wordCount(target);
  const closest = shuffle(
    pool.filter(
      (sentence) => sentence !== target && !sameVisemes(visemesOf(sentence), targetVisemes),
    ),
    rng,
  )
    .map((sentence) => ({ sentence, distance: Math.abs(wordCount(sentence) - targetWords) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, CLOSE_COUNT)
    .map(({ sentence }) => sentence);
  return shuffle(closest, rng).slice(0, DISTRACTOR_COUNT);
};

const entryFor = (target: string): FindSentence =>
  FIND_SENTENCES.find((entry) => entry.target === target) as FindSentence;

const roundFor = (
  theme: GameThemeId,
  rounds: readonly SourcedSentence[],
  level: number,
  rng: Rng,
  generated: readonly string[],
): ChoiceRound => {
  const round = rounds[Math.min(rounds.length, Math.max(1, level)) - 1] as SourcedSentence;
  const target = round.sentence;
  const cards =
    theme === LARGAS_THEME
      ? entryFor(target).cards
      : [target, ...distractorsFor(target, optionPool(theme, generated), rng)];
  return choiceRound(target, cards, rng);
};

export const createQueFrase = (
  rng: Rng = Math.random,
  {
    theme = DEFAULT_THEME,
    level = 1,
    difficultyOffset = 0,
    recent = [],
    generated = NO_GENERATED,
  }: {
    readonly theme?: GameThemeId;
    readonly level?: number;
    readonly difficultyOffset?: number;
    readonly recent?: readonly string[];
    readonly generated?: GeneratedPool;
  } = {},
): QueFraseState => {
  const allGenerated =
    theme === LARGAS_THEME ? EMPTY_SENTENCES : unique([...generated.all, ...generated.ready]);
  const rounds = dealSourced({
    prepared: poolFor(theme),
    generated: theme === LARGAS_THEME ? NO_GENERATED : generated,
    recent,
    rng,
  });
  const startLevel = Math.min(
    rounds.length,
    Math.max(1, Math.round(Number.isFinite(level) ? level : 1)),
  );
  return {
    theme,
    level: startLevel,
    rounds,
    generated: allGenerated,
    difficultyOffset,
    round: roundFor(theme, rounds, startLevel, rng, allGenerated),
    phase: 'playing',
    finished: false,
  };
};

export const answerQueFrase = (state: QueFraseState, pick: string): QueFraseState => {
  if (state.phase !== 'playing') return state;
  const correct = pick === state.round.target;
  const last = state.level >= state.rounds.length;
  return {
    ...state,
    pick,
    phase: correct ? 'correct' : 'wrong',
    level: correct && !last ? state.level + 1 : state.level,
    finished: correct && last,
  };
};

export const nextQueFrase = (state: QueFraseState, rng: Rng = Math.random): QueFraseState =>
  state.finished
    ? state
    : {
        ...state,
        pick: undefined,
        phase: 'playing',
        round: roundFor(state.theme, state.rounds, state.level, rng, state.generated),
      };
