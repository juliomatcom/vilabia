import { FIND_SENTENCES, ORDER_SENTENCES, THEMES } from '@/lib/domain/phrases';
import { remember } from './deal';
import { construyeGeneratedRounds, construyeRounds, extraCountFor, extrasFor } from './construye';
import {
  check,
  createOrdena,
  isFull,
  nextOrdena,
  place,
  tokenize,
  wordCount,
  type OrdenaState,
} from './ordena';
import { LARGAS_THEME, MIN_SENTENCE_WORDS, ROUNDS_PER_SESSION, themeSentences } from './shared';

const theme = THEMES[0]!;

const roundsFor = (recent: readonly string[] = []) => construyeRounds(theme.id, recent, () => 0);

const play = (recent: readonly string[] = []): OrdenaState => {
  const rounds = roundsFor(recent);
  return createOrdena(() => 0, { theme: theme.id, rounds });
};

const extraIds = (game: OrdenaState): readonly number[] =>
  game.shuffled.filter((token) => token.id >= game.answer.length).map((token) => token.id);

const solve = (game: OrdenaState): OrdenaState =>
  check(game.answer.reduce((state, token) => place(state, token.id), game));

describe('Construye la frase rounds', () => {
  it('takes extras only from words the sentence does not have', () => {
    expect(extrasFor('Mi gato come', ['Mi pato come', 'Mi gata come.'])).toEqual(['pato', 'gata']);
  });

  it('deals more extras as sentences grow', () => {
    expect([3, 4, 5, 6, 7, 10].map(extraCountFor)).toEqual([2, 2, 3, 3, 4, 4]);
  });

  it('deals ten theme sentences of three words or more, sorted by word count', () => {
    const rounds = roundsFor();
    const counts = rounds.map((round) => wordCount(round.sentence));

    expect(rounds).toHaveLength(ROUNDS_PER_SESSION);
    expect(new Set(rounds.map((round) => round.sentence)).size).toBe(ROUNDS_PER_SESSION);
    expect(
      rounds.every(
        (round) =>
          theme.sentences.includes(round.sentence) &&
          wordCount(round.sentence) >= MIN_SENTENCE_WORDS,
      ),
    ).toBe(true);
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1]!)).toBe(true);
  });

  it('takes extras from the theme’s other sentences and caps them with extraCountFor', () => {
    const rounds = roundsFor();
    rounds.forEach((round) => {
      const own = tokenize(round.sentence).map((token) => token.text);
      const expected = extrasFor(
        round.sentence,
        theme.sentences.filter((other) => other !== round.sentence),
      );
      expect(round.extras).toEqual(expected);
      expect(round.extras.filter((word) => own.includes(word))).toEqual([]);
      expect(round.extraCount).toBe(
        Math.min(round.extras.length, extraCountFor(wordCount(round.sentence))),
      );
    });
  });

  it('uses ORDER_SENTENCES and FIND_SENTENCES targets for Frases largas, deduped', () => {
    const pool = themeSentences(LARGAS_THEME);
    expect(new Set(pool).size).toBe(pool.length);
    expect(ORDER_SENTENCES.every((sentence) => pool.includes(sentence))).toBe(true);
    expect(FIND_SENTENCES.every((entry) => pool.includes(entry.target))).toBe(true);
    const rounds = construyeRounds(LARGAS_THEME, [], () => 0);
    expect(rounds).toHaveLength(ROUNDS_PER_SESSION);
    expect(rounds.every((round) => pool.includes(round.sentence))).toBe(true);
  });

  it('shares no sentence between two consecutive games of the same theme', () => {
    const first = roundsFor().map((round) => round.sentence);
    const recent = first.reduce<readonly string[]>(
      (history, sentence) => remember(history, sentence),
      [],
    );
    const second = roundsFor(recent).map((round) => round.sentence);
    expect(second.filter((sentence) => first.includes(sentence))).toEqual([]);
  });

  it('uses generated sentences as targets and takes extras from theme and generated sentences', () => {
    const generated = ['El dragón verde canta ópera.'];
    const rounds = construyeRounds(theme.id, [], () => 0, {
      ready: generated,
      all: generated,
    });
    const ai = rounds.filter((round) => round.source === 'ai');
    expect(ai.map((round) => round.sentence)).toEqual(generated);
    const round = ai[0]!;
    expect(round.extras).toEqual(
      extrasFor(
        round.sentence,
        [...theme.sentences, ...generated].filter((s) => s !== round.sentence),
      ),
    );
    expect(round.extraCount).toBe(
      Math.min(round.extras.length, extraCountFor(wordCount(round.sentence))),
    );
  });

  it('builds generated rounds with source and extras', () => {
    const generated = ['El dragón verde canta ópera.', 'Dos palabras.'];
    const rounds = construyeGeneratedRounds(theme.id, generated, [
      'El castillo flota entre las nubes.',
    ]);
    expect(rounds).toHaveLength(1);
    expect(rounds[0]?.sentence).toBe(generated[0]);
    expect(rounds[0]?.source).toBe('ai');
    expect(rounds[0]?.extras).toContain('castillo');
  });
});

describe('Construye la frase play', () => {
  it('deals the sentence’s words plus the round’s extras', () => {
    const game = play();
    const round = roundsFor()[0];
    expect(game.shuffled).toHaveLength(game.answer.length + (round?.extraCount ?? 0));
    expect(extraIds(game)).toHaveLength(round?.extraCount ?? 0);
    expect(game.slots).toHaveLength(game.answer.length);
  });

  it('never deals the sentence’s own words in order', () => {
    Array.from({ length: 30 }, () => play()).forEach((game) => {
      const own = game.shuffled.filter((token) => token.id < game.answer.length);
      expect(own.map((token) => token.text).join(' ')).not.toBe(
        game.answer.map((token) => token.text).join(' '),
      );
    });
  });

  it('marks an extra word wrong and sends it back to the pile', () => {
    const game = play();
    const [extra] = extraIds(game);
    const filled = game.answer
      .slice(1)
      .reduce((state, token) => place(state, token.id), place(game, extra as number));
    expect(isFull(filled)).toBe(true);
    const checked = check(filled);
    expect(checked.phase).toBe('checked');
    expect(checked.slots).not.toContain(extra);
  });

  it('passes with only the sentence’s words in order, and plays to the last round', () => {
    expect(solve(play()).phase).toBe('correct');
    const rounds = roundsFor();
    let game = createOrdena(() => 0, { theme: theme.id, rounds });
    rounds.forEach((round, index) => {
      expect(game.sentence).toBe(round.sentence);
      const done = solve(game);
      if (index === rounds.length - 1) {
        expect(done.finished).toBe(true);
        expect(nextOrdena(done)).toBe(done);
      } else {
        game = nextOrdena(done);
      }
    });
  });
});
