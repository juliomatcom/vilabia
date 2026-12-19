import { dealSourced, NO_GENERATED, type GeneratedPool, type RoundSource } from './deal';
import {
  DEFAULT_THEME,
  MIN_SENTENCE_WORDS,
  shuffle,
  themeSentences,
  tokenize,
  wordCount,
  type GameThemeId,
  type Rng,
  type Token,
} from './shared';

export { tokenize, wordCount } from './shared';
export type { Token } from './shared';

export type OrdenaPhase = 'arranging' | 'checked' | 'correct';

export type WordRound = {
  readonly sentence: string;
  readonly extras: readonly string[];
  readonly extraCount: number;
  readonly source: RoundSource;
};

export type OrdenaState = {
  readonly theme: GameThemeId;
  readonly rounds: readonly WordRound[];
  readonly level: number;
  readonly difficultyOffset: number;
  readonly sentence: string;
  readonly answer: readonly Token[];
  readonly shuffled: readonly Token[];
  readonly slots: readonly (number | undefined)[];
  readonly locked: readonly number[];
  readonly phase: OrdenaPhase;
  readonly score?: number;
  readonly finished: boolean;
};

export const ordenaRounds = (
  theme: GameThemeId,
  recent: readonly string[],
  rng: Rng,
  generated: GeneratedPool = NO_GENERATED,
): readonly WordRound[] => {
  const prepared = themeSentences(theme).filter(
    (sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS,
  );
  const ready = generated.ready.filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS);
  return dealSourced({
    prepared,
    generated: { ready, all: generated.all },
    recent,
    rng,
  }).map(({ sentence, source }) => ({
    sentence,
    extras: [],
    extraCount: 0,
    source,
  }));
};

export const ordenaGeneratedRounds = (sentences: readonly string[]): readonly WordRound[] =>
  sentences
    .filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS)
    .map((sentence) => ({
      sentence,
      extras: [],
      extraCount: 0,
      source: 'ai' as const,
    }));

const SHUFFLE_ATTEMPTS = 12;

const sameOrder = (a: readonly Token[], b: readonly Token[]): boolean =>
  a.length === b.length && a.every((token, index) => token.text === b[index]?.text);

// Fallback when every random shuffle happened to read in order.
const forceDifferent = (tokens: readonly Token[]): readonly Token[] => {
  const other = tokens.findIndex((token) => token.text !== tokens[0]?.text);
  if (other < 0) return tokens;
  return tokens.map((token, index) =>
    index === 0 ? (tokens[other] as Token) : index === other ? (tokens[0] as Token) : token,
  );
};

export const shuffleTokens = (tokens: readonly Token[], rng: Rng): readonly Token[] => {
  const attempts = Array.from({ length: SHUFFLE_ATTEMPTS }, () => shuffle(tokens, rng));
  return attempts.find((order) => !sameOrder(order, tokens)) ?? forceDifferent(tokens);
};

const roundAtLevel = (level: number, rounds: readonly WordRound[]): WordRound =>
  rounds[Math.min(rounds.length, Math.max(1, level)) - 1] as WordRound;

// Extras are slotted between the shuffled words without reordering them, so the
// sentence's own words still never read in order.
export const dealPile = (
  answer: readonly Token[],
  extras: readonly string[],
  rng: Rng,
): readonly Token[] => {
  const words = shuffleTokens(answer, rng).map((token, index) => ({ token, key: index }));
  const extraTokens = extras.map((text, index) => ({
    token: { id: answer.length + index, text },
    key: rng() * answer.length,
  }));
  return [...words, ...extraTokens].sort((a, b) => a.key - b.key).map(({ token }) => token);
};

const roundAt = (
  theme: GameThemeId,
  level: number,
  difficultyOffset: number,
  rng: Rng,
  rounds: readonly WordRound[],
): OrdenaState => {
  const round = roundAtLevel(level, rounds);
  const answer = tokenize(round.sentence);
  return {
    theme,
    rounds,
    level,
    difficultyOffset,
    sentence: round.sentence,
    answer,
    shuffled: dealPile(answer, shuffle(round.extras, rng).slice(0, round.extraCount), rng),
    slots: answer.map(() => undefined),
    locked: [],
    phase: 'arranging',
    finished: false,
  };
};

export const createOrdena = (
  rng: Rng = Math.random,
  {
    theme = DEFAULT_THEME,
    level = 1,
    recent = [],
    difficultyOffset = 0,
    rounds,
  }: {
    readonly theme?: GameThemeId;
    readonly level?: number;
    readonly recent?: readonly string[];
    readonly difficultyOffset?: number;
    readonly rounds?: readonly WordRound[];
  } = {},
): OrdenaState => {
  const session = rounds ?? ordenaRounds(theme, recent, rng);
  const startLevel = Math.min(
    session.length,
    Math.max(1, Math.round(Number.isFinite(level) ? level : 1)),
  );
  return roundAt(theme, startLevel, difficultyOffset, rng, session);
};

export const isPlaced = (state: OrdenaState, id: number): boolean => state.slots.includes(id);

export const tokenById = (state: OrdenaState, id: number): Token | undefined =>
  state.shuffled.find((token) => token.id === id);

export const place = (state: OrdenaState, id: number): OrdenaState => {
  const empty = state.slots.indexOf(undefined);
  if (state.phase === 'correct' || empty < 0 || isPlaced(state, id)) return state;
  return {
    ...state,
    phase: 'arranging',
    slots: state.slots.map((slot, index) => (index === empty ? id : slot)),
  };
};

export const unplace = (state: OrdenaState, slot: number): OrdenaState => {
  if (state.phase === 'correct' || state.locked.includes(slot)) return state;
  return {
    ...state,
    phase: 'arranging',
    slots: state.slots.map((id, index) => (index === slot ? undefined : id)),
  };
};

export const clearSlots = (state: OrdenaState): OrdenaState =>
  state.phase === 'correct'
    ? state
    : {
        ...state,
        phase: 'arranging',
        slots: state.slots.map((id, index) => (state.locked.includes(index) ? id : undefined)),
      };

export const isFull = (state: OrdenaState): boolean => !state.slots.includes(undefined);

// By text, not id: a repeated word is right in either of its places.
export const slotMarks = (state: OrdenaState): readonly boolean[] =>
  state.slots.map(
    (id, index) => id !== undefined && tokenById(state, id)?.text === state.answer[index]?.text,
  );

export const check = (state: OrdenaState): OrdenaState => {
  if (state.phase === 'correct' || !isFull(state)) return state;
  const marks = slotMarks(state);
  const score = marks.filter(Boolean).length;
  if (score === state.answer.length) {
    const last = state.level >= state.rounds.length;
    return {
      ...state,
      score,
      phase: 'correct',
      locked: marks.map((_, index) => index),
      finished: last,
    };
  }
  return {
    ...state,
    score,
    phase: 'checked',
    locked: marks.flatMap((right, index) => (right ? [index] : [])),
    slots: state.slots.map((id, index) => (marks[index] ? id : undefined)),
  };
};

export const placeAndCheck = (state: OrdenaState, id: number): OrdenaState => {
  const placed = place(state, id);
  return placed !== state && isFull(placed) ? check(placed) : placed;
};

export const nextOrdena = (state: OrdenaState, rng: Rng = Math.random): OrdenaState =>
  state.finished || state.phase !== 'correct'
    ? state
    : roundAt(state.theme, state.level + 1, state.difficultyOffset, rng, state.rounds);
