import { shuffle, type Rng } from '@/lib/application/games/frases/shared';
import { MAX_SPELLED, spellNumber } from '@/lib/domain/words/numbers';
import { NUMBERS_TOPIC, TOPICS, type Topic } from '@/lib/domain/words/topics';

export type WordRound = {
  readonly topic: Topic;
  readonly index: number;
  readonly hints: number;
  readonly phase: 'playing' | 'missed' | 'correct';
  readonly finished: boolean;
};

export const DEFAULT_TOPIC = TOPICS[0]!.id;

export const topicById = (id: string): Topic =>
  TOPICS.find((topic) => topic.id === id) ?? TOPICS[0]!;

/** How many numbers a session draws from each range, easiest range first. */
const NUMBER_RANGES = [
  { from: 0, to: 20, count: 3 },
  { from: 21, to: 99, count: 3 },
  { from: 100, to: MAX_SPELLED, count: 4 },
];

const sessionOf = (topic: Topic, rng: Rng): Topic =>
  topic.id !== NUMBERS_TOPIC
    ? topic
    : {
        ...topic,
        words: NUMBER_RANGES.flatMap(({ from, to, count }) =>
          shuffle(topic.words.slice(from, to + 1), rng).slice(0, count),
        ),
      };

const roundAt = (topic: Topic, index: number): WordRound => ({
  topic,
  index,
  hints: 0,
  phase: 'playing',
  finished: false,
});

export const createRound = (topicId: string, rng: Rng, level = 1): WordRound => {
  const topic = sessionOf(topicById(topicId), rng);
  return roundAt(topic, Math.min(topic.words.length - 1, Math.max(0, level - 1)));
};

export const wordOf = ({ topic, index }: WordRound): string => topic.words[index]!;

/** Accents and capitals are spelling, not lipreading; `ñ` is its own letter. */
const keyOf = (text: string): string =>
  text
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/(?<!n)\u0303|[\u0300-\u0302\u0304-\u036f]/gu, '')
    .normalize('NFC')
    .replace(/[^\p{L} ]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();

/** A number may be answered in figures. */
const asWords = (answer: string): string => {
  const figures = answer.trim();
  return /^\d+$/u.test(figures) && Number(figures) <= MAX_SPELLED
    ? spellNumber(Number(figures))
    : answer;
};

export const isRight = (word: string, answer: string): boolean =>
  keyOf(word) === keyOf(asWords(answer));

export const hasMoreHints = (round: WordRound): boolean =>
  round.hints < [...wordOf(round)].filter((letter) => letter !== ' ').length;

export type Slot = {
  /** A space between two words, shown as a gap. */
  readonly gap: boolean;
  readonly letter?: string;
};

/** The word's letters, the first `hints` of them uncovered. Nothing before the first hint. */
export const slotsOf = (round: WordRound): readonly Slot[] => {
  if (round.hints === 0) return [];
  const letters = [...wordOf(round)];
  return letters.map((letter, at) => {
    if (letter === ' ') return { gap: true };
    const order = letters.slice(0, at).filter((earlier) => earlier !== ' ').length;
    return order < round.hints ? { gap: false, letter } : { gap: false };
  });
};

export const hint = (round: WordRound): WordRound =>
  round.phase === 'correct' || !hasMoreHints(round) ? round : { ...round, hints: round.hints + 1 };

export const submit = (round: WordRound, answer: string): WordRound => {
  if (round.phase === 'correct' || keyOf(asWords(answer)).length === 0) return round;
  return { ...round, phase: isRight(wordOf(round), answer) ? 'correct' : 'missed' };
};

export const advance = (round: WordRound): WordRound => {
  if (round.phase !== 'correct') return round;
  return round.index + 1 >= round.topic.words.length
    ? { ...round, finished: true }
    : roundAt(round.topic, round.index + 1);
};
