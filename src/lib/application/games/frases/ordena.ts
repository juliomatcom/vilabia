import { ORDER_SENTENCES } from '@/lib/domain/phrases';
import { shuffle, type Rng } from './shared';

const SHUFFLE_ATTEMPTS = 12;

/** One word of the sentence. `id` tells apart repeated words (`de … de`). */
export type Token = {
  readonly id: number;
  readonly text: string;
};

export type OrdenaPhase = 'arranging' | 'checked' | 'correct';

export type OrdenaState = {
  /** 1-based; one authored sentence per level. */
  readonly level: number;
  readonly difficultyOffset: number;
  readonly sentence: string;
  /** The words in the order they were said. */
  readonly answer: readonly Token[];
  /** The words as offered to the learner: never in the answer's order. */
  readonly shuffled: readonly Token[];
  /** One slot per word; `undefined` is an empty slot. */
  readonly slots: readonly (number | undefined)[];
  /** Slot indexes already confirmed correct by a check; they stay put. */
  readonly locked: readonly number[];
  readonly phase: OrdenaPhase;
  /** Words in the right place at the last check. */
  readonly score?: number;
  readonly finished: boolean;
};

export const ORDENA_LEVELS = ORDER_SENTENCES.length;

/** The first word is lowercased: its capital letter would give away where the sentence starts. */
export const tokenize = (sentence: string): readonly Token[] =>
  sentence
    .split(/\s+/u)
    .map((word) => word.replace(/[.,;:¿?¡!«»"]/gu, ''))
    .filter((word) => word.length > 0)
    .map((text, id) => ({ id, text: id === 0 ? text.toLocaleLowerCase('es') : text }));

const sameOrder = (a: readonly Token[], b: readonly Token[]): boolean =>
  a.length === b.length && a.every((token, index) => token.text === b[index]?.text);

/** Swaps the first word with the first different one: never equal to the answer. */
const forceDifferent = (tokens: readonly Token[]): readonly Token[] => {
  const other = tokens.findIndex((token) => token.text !== tokens[0]?.text);
  if (other < 0) return tokens;
  return tokens.map((token, index) =>
    index === 0 ? (tokens[other] as Token) : index === other ? (tokens[0] as Token) : token,
  );
};

/** A random order of the words that never reads as the sentence itself. */
export const shuffleTokens = (tokens: readonly Token[], rng: Rng): readonly Token[] => {
  const attempts = Array.from({ length: SHUFFLE_ATTEMPTS }, () => shuffle(tokens, rng));
  return attempts.find((order) => !sameOrder(order, tokens)) ?? forceDifferent(tokens);
};

const sentenceAt = (level: number, sentences: readonly string[]): string =>
  sentences[Math.min(sentences.length, Math.max(1, level)) - 1] as string;

const roundAt = (
  level: number,
  difficultyOffset: number,
  rng: Rng,
  sentences: readonly string[],
): OrdenaState => {
  const sentence = sentenceAt(level, sentences);
  const answer = tokenize(sentence);
  return {
    level,
    difficultyOffset,
    sentence,
    answer,
    shuffled: shuffleTokens(answer, rng),
    slots: answer.map(() => undefined),
    locked: [],
    phase: 'arranging',
    finished: false,
  };
};

export const createOrdena = (
  rng: Rng = Math.random,
  { level = 1, difficultyOffset = 0, sentences = ORDER_SENTENCES } = {},
): OrdenaState => roundAt(level, difficultyOffset, rng, sentences);

export const isPlaced = (state: OrdenaState, id: number): boolean => state.slots.includes(id);

export const tokenById = (state: OrdenaState, id: number): Token | undefined =>
  state.answer.find((token) => token.id === id);

/** Puts a word in the first empty slot. A check that found mistakes is cleared by any move. */
export const place = (state: OrdenaState, id: number): OrdenaState => {
  const empty = state.slots.indexOf(undefined);
  if (state.phase === 'correct' || empty < 0 || isPlaced(state, id)) return state;
  return {
    ...state,
    phase: 'arranging',
    slots: state.slots.map((slot, index) => (index === empty ? id : slot)),
  };
};

/** Sends the word in a slot back to the pile, unless a check confirmed it. */
export const unplace = (state: OrdenaState, slot: number): OrdenaState => {
  if (state.phase === 'correct' || state.locked.includes(slot)) return state;
  return {
    ...state,
    phase: 'arranging',
    slots: state.slots.map((id, index) => (index === slot ? undefined : id)),
  };
};

/** Empties every slot a check has not confirmed. */
export const clearSlots = (state: OrdenaState): OrdenaState =>
  state.phase === 'correct'
    ? state
    : {
        ...state,
        phase: 'arranging',
        slots: state.slots.map((id, index) => (state.locked.includes(index) ? id : undefined)),
      };

export const isFull = (state: OrdenaState): boolean => !state.slots.includes(undefined);

/** Per slot: does it hold the word the sentence has there? Matches by text, so repeats count. */
export const slotMarks = (state: OrdenaState): readonly boolean[] =>
  state.slots.map(
    (id, index) => id !== undefined && tokenById(state, id)?.text === state.answer[index]?.text,
  );

/**
 * Scores the words in the right place. A complete correct order passes the round and
 * advances the level; otherwise the right words lock in place and the wrong ones go back
 * to the pile for another try.
 */
export const check = (
  state: OrdenaState,
  sentences: readonly string[] = ORDER_SENTENCES,
): OrdenaState => {
  if (state.phase === 'correct' || !isFull(state)) return state;
  const marks = slotMarks(state);
  const score = marks.filter(Boolean).length;
  if (score === state.answer.length) {
    const last = state.level >= sentences.length;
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

export const nextOrdena = (
  state: OrdenaState,
  rng: Rng = Math.random,
  sentences: readonly string[] = ORDER_SENTENCES,
): OrdenaState =>
  state.finished || state.phase !== 'correct'
    ? state
    : roundAt(state.level + 1, state.difficultyOffset, rng, sentences);

export const restartOrdena = (state: OrdenaState, rng: Rng = Math.random): OrdenaState =>
  createOrdena(rng, { difficultyOffset: state.difficultyOffset });
