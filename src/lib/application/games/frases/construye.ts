import { dealSourced, NO_GENERATED, type GeneratedPool } from './deal';
import {
  MIN_SENTENCE_WORDS,
  themeSentences,
  tokenize,
  wordCount,
  type GameThemeId,
  type Rng,
} from './shared';
import type { WordRound } from './ordena';

const wordsOf = (sentence: string): readonly string[] => tokenize(sentence).map((t) => t.text);

const unique = (items: readonly string[]): readonly string[] =>
  items.filter((item, index) => items.indexOf(item) === index);

export const extrasFor = (sentence: string, neighbours: readonly string[]): readonly string[] => {
  const own = wordsOf(sentence);
  const words = neighbours.flatMap(wordsOf).filter((word) => !own.includes(word));
  return words.filter((word, index) => words.indexOf(word) === index);
};

export const extraCountFor = (words: number): number => (words <= 4 ? 2 : words <= 6 ? 3 : 4);

const puzzleRound = (
  sentence: string,
  source: WordRound['source'],
  neighbours: readonly string[],
): WordRound => {
  const extras = extrasFor(
    sentence,
    neighbours.filter((other) => other !== sentence),
  );
  const words = wordCount(sentence);
  return {
    sentence,
    extras,
    extraCount: Math.min(extras.length, extraCountFor(words)),
    source,
  };
};

export const construyeRounds = (
  theme: GameThemeId,
  recent: readonly string[],
  rng: Rng,
  generated: GeneratedPool = NO_GENERATED,
): readonly WordRound[] => {
  const sentences = themeSentences(theme);
  const neighbours = unique([...sentences, ...generated.all, ...generated.ready]);
  const prepared = sentences.filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS);
  const ready = generated.ready.filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS);
  return dealSourced({
    prepared,
    generated: { ready, all: generated.all },
    recent,
    rng,
  }).map(({ sentence, source }) => puzzleRound(sentence, source, neighbours));
};

export const construyeGeneratedRounds = (
  theme: GameThemeId,
  sentences: readonly string[],
  generated: readonly string[] = [],
): readonly WordRound[] => {
  const neighbours = unique([...themeSentences(theme), ...generated, ...sentences]);
  return sentences
    .filter((sentence) => wordCount(sentence) >= MIN_SENTENCE_WORDS)
    .map((sentence) => puzzleRound(sentence, 'ai', neighbours));
};
