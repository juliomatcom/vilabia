import { ROUNDS_PER_SESSION, shuffle, wordCount, type Rng } from './shared';

export type RoundSource = 'ai' | 'prepared';

export type SourcedSentence = {
  readonly sentence: string;
  readonly source: RoundSource;
};

export type GeneratedPool = {
  readonly ready: readonly string[];
  readonly all: readonly string[];
};

export const EMPTY_SENTENCES: readonly string[] = [];
export const NO_GENERATED: GeneratedPool = { ready: EMPTY_SENTENCES, all: EMPTY_SENTENCES };

export type DealSentencesOptions = {
  readonly pool: readonly string[];
  readonly recent: readonly string[];
  readonly count: number;
  readonly rng: Rng;
};

export const dealSentences = ({
  pool,
  recent,
  count,
  rng,
}: DealSentencesOptions): readonly string[] => {
  const unique = pool.filter((sentence, index) => pool.indexOf(sentence) === index);
  const unseen = shuffle(
    unique.filter((sentence) => !recent.includes(sentence)),
    rng,
  );
  const seen = unique
    .filter((sentence) => recent.includes(sentence))
    .sort((a, b) => recent.indexOf(a) - recent.indexOf(b));
  const chosen = unseen.slice(0, Math.max(0, count));
  const fill = seen.slice(0, Math.max(0, count - chosen.length));
  return shuffle([...chosen, ...fill], rng);
};

export const remember = (
  recent: readonly string[],
  sentence: string,
  limit = 150,
): readonly string[] => {
  const next = [...recent.filter((item) => item !== sentence), sentence];
  return next.length > limit ? next.slice(next.length - limit) : next;
};

export const dealSession = ({
  pool,
  recent,
  rng,
  count = ROUNDS_PER_SESSION,
}: Omit<DealSentencesOptions, 'count'> & { readonly count?: number }): readonly string[] =>
  [...dealSentences({ pool, recent, count, rng })].sort((a, b) => wordCount(a) - wordCount(b));

export const dealSourced = ({
  prepared,
  generated,
  recent,
  rng,
  count = ROUNDS_PER_SESSION,
}: Omit<DealSentencesOptions, 'pool' | 'count'> & {
  readonly prepared: readonly string[];
  readonly generated: GeneratedPool;
  readonly count?: number;
}): readonly SourcedSentence[] => {
  const ready = generated.ready.filter(
    (sentence, index) => generated.ready.indexOf(sentence) === index,
  );
  const ai = dealSentences({ pool: ready, recent, count, rng });
  const preparedPool = prepared.filter((sentence) => !ready.includes(sentence));
  const preparedPicked = dealSentences({
    pool: preparedPool,
    recent,
    count: Math.max(0, count - ai.length),
    rng,
  });
  const sourced: readonly SourcedSentence[] = [
    ...ai.map((sentence) => ({ sentence, source: 'ai' as const })),
    ...preparedPicked.map((sentence) => ({ sentence, source: 'prepared' as const })),
  ];
  return [...sourced].sort((a, b) => wordCount(a.sentence) - wordCount(b.sentence));
};

export const withGenerated = <R extends { readonly source: RoundSource }>(
  rounds: readonly R[],
  fromIndex: number,
  fresh: readonly R[],
): readonly R[] => {
  if (fresh.length === 0) return rounds;
  const start = Math.min(rounds.length, Math.max(0, fromIndex));
  const room = rounds.length - start;
  if (room <= 0) return rounds;
  const replacement = fresh.slice(0, room);
  return [...rounds.slice(0, start), ...replacement, ...rounds.slice(start + replacement.length)];
};
