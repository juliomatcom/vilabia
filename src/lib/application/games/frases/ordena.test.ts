import { ORDER_SENTENCES, THEMES } from '@/lib/domain/phrases';
import { remember } from './deal';
import {
  check,
  clearSlots,
  createOrdena,
  dealPile,
  nextOrdena,
  ordenaGeneratedRounds,
  ordenaRounds,
  place,
  placeAndCheck,
  shuffleTokens,
  slotMarks,
  tokenize,
  unplace,
  wordCount,
  type OrdenaState,
  type WordRound,
} from './ordena';
import {
  DEFAULT_THEME,
  LARGAS_THEME,
  MIN_SENTENCE_WORDS,
  ROUNDS_PER_SESSION,
  themeSentences,
} from './shared';

const theme = THEMES[0]!;

const play = (rounds: readonly WordRound[] = ordenaRounds(theme.id, [], () => 0)): OrdenaState =>
  createOrdena(() => 0, { theme: theme.id, rounds });

const placeAll = (state: OrdenaState, ids: readonly number[]): OrdenaState =>
  ids.reduce((game, id) => place(game, id), state);

const solve = (state: OrdenaState): OrdenaState =>
  check(
    placeAll(
      state,
      state.answer.map((token) => token.id),
    ),
  );

const texts = (tokens: readonly { readonly text: string }[]): string =>
  tokens.map((token) => token.text).join(' ');

describe('theme sessions', () => {
  it('deals ten theme sentences of three words or more, sorted by word count', () => {
    const sentences = ordenaRounds(theme.id, [], () => 0);
    const counts = sentences.map((round) => wordCount(round.sentence));

    expect(sentences).toHaveLength(ROUNDS_PER_SESSION);
    expect(new Set(sentences.map((round) => round.sentence)).size).toBe(ROUNDS_PER_SESSION);
    expect(
      sentences.every(
        (round) =>
          theme.sentences.includes(round.sentence) &&
          wordCount(round.sentence) >= MIN_SENTENCE_WORDS,
      ),
    ).toBe(true);
    expect(counts.every((count, index) => index === 0 || count >= counts[index - 1]!)).toBe(true);
  });

  it('uses ORDER_SENTENCES and FIND_SENTENCES targets for Frases largas, deduped', () => {
    const pool = themeSentences(LARGAS_THEME);
    expect(new Set(pool).size).toBe(pool.length);
    expect(ORDER_SENTENCES.every((sentence) => pool.includes(sentence))).toBe(true);
    const rounds = ordenaRounds(LARGAS_THEME, [], () => 0);
    expect(rounds).toHaveLength(ROUNDS_PER_SESSION);
    expect(rounds.every((round) => pool.includes(round.sentence))).toBe(true);
  });

  it('shares no sentence between two consecutive games of the same theme', () => {
    const first = ordenaRounds(theme.id, [], Math.random).map((round) => round.sentence);
    const recent = first.reduce<readonly string[]>(
      (history, sentence) => remember(history, sentence),
      [],
    );
    const second = ordenaRounds(theme.id, recent, Math.random).map((round) => round.sentence);
    expect(second.filter((sentence) => first.includes(sentence))).toEqual([]);
  });

  it('defaults to the first theme', () => {
    expect(play().theme).toBe(DEFAULT_THEME);
  });

  it('starts from a saved level in a fresh session', () => {
    const rounds = ordenaRounds(theme.id, [], () => 0);
    const game = createOrdena(() => 0, { theme: theme.id, rounds, level: 6 });
    expect(game.level).toBe(6);
    expect(game.sentence).toBe(rounds[5]?.sentence);
    expect(createOrdena(() => 0, { theme: theme.id, rounds, level: 99 }).level).toBe(10);
  });

  it('deals generated sentences first with source and fills with prepared ones', () => {
    const generated = ['El dragón verde canta ópera.', 'Mi robot cocina paella valenciana.'];
    const rounds = ordenaRounds(theme.id, [], () => 0, { ready: generated, all: generated });

    expect(
      rounds
        .filter((round) => round.source === 'ai')
        .map((round) => round.sentence)
        .sort(),
    ).toEqual([...generated].sort());
    expect(rounds.filter((round) => round.source === 'prepared')).toHaveLength(8);
  });

  it('builds generated rounds only for sentences of three or more words', () => {
    expect(ordenaGeneratedRounds(['Hola amigo mío.', 'Dos palabras.'])).toEqual([
      { sentence: 'Hola amigo mío.', extras: [], extraCount: 0, source: 'ai' },
    ]);
  });
});

describe('Ordena la frase', () => {
  it('splits a sentence into words without punctuation', () => {
    expect(texts(tokenize('¿Has visto, Ana, la tele?'))).toBe('has visto ana la tele');
  });

  it('shows every word in lowercase: no capital singles a chip out', () => {
    expect(
      themeSentences(DEFAULT_THEME)
        .flatMap((sentence) => tokenize(sentence))
        .filter((token) => /\p{Lu}/u.test(token.text)),
    ).toEqual([]);
  });

  it('never offers the words already in order', () => {
    const rng = () => 0.5;
    theme.sentences.forEach((sentence) => {
      const tokens = tokenize(sentence);
      expect(texts(shuffleTokens(tokens, rng))).not.toBe(texts(tokens));
      expect(texts(shuffleTokens(tokens, Math.random))).not.toBe(texts(tokens));
    });
  });

  it('keeps every word when shuffling', () => {
    const tokens = tokenize(theme.sentences[2] as string);
    expect(texts([...shuffleTokens(tokens, Math.random)].sort((a, b) => a.id - b.id))).toBe(
      texts(tokens),
    );
  });

  it('fills slots in order and frees them on demand', () => {
    const game = play();
    const [first, second] = game.shuffled;
    const placed = placeAll(game, [first?.id as number, second?.id as number]);
    expect(placed.slots.slice(0, 2)).toEqual([first?.id, second?.id]);
    expect(place(placed, first?.id as number)).toBe(placed);
    expect(unplace(placed, 0).slots[0]).toBeUndefined();
  });

  it('clears every slot a check has not confirmed', () => {
    const game = play();
    const ids = game.answer.map((token) => token.id);
    const checked = check(placeAll(game, [ids[1], ids[0], ...ids.slice(2)] as number[]));
    const refilled = placeAll(checked, [ids[1] as number]);
    const cleared = clearSlots(refilled);
    expect(cleared.slots.filter((slot) => slot !== undefined)).toHaveLength(ids.length - 2);
    expect(
      clearSlots(placeAll(game, ids.slice(0, 3))).slots.every((slot) => slot === undefined),
    ).toBe(true);
  });

  it('checks the sentence when its last word is placed', () => {
    const game = play();
    const ids = game.answer.map((token) => token.id);
    const almost = ids.slice(0, -1).reduce((state, id) => placeAndCheck(state, id), game);
    expect(almost.phase).toBe('arranging');
    expect(placeAndCheck(almost, ids.at(-1) as number).phase).toBe('correct');
    const wrong = [ids[1], ids[0], ...ids.slice(2)] as number[];
    expect(wrong.reduce((state, id) => placeAndCheck(state, id), game).phase).toBe('checked');
  });

  it('ignores a word that cannot be placed', () => {
    const game = play();
    const placed = placeAndCheck(game, 0);
    expect(placeAndCheck(placed, 0)).toBe(placed);
  });

  it('only checks a full sentence', () => {
    const game = play();
    expect(check(place(game, 0))).toEqual(place(game, 0));
  });

  it('passes a correct order and advances the round', () => {
    const game = play();
    const done = solve(game);
    expect(done.phase).toBe('correct');
    expect(done.score).toBe(done.answer.length);
    const next = nextOrdena(done);
    expect(next.level).toBe(2);
    expect(next.sentence).toBe(game.rounds[1]?.sentence);
  });

  it('scores words in the right place, keeps them and returns the rest', () => {
    const game = play();
    const ids = game.answer.map((token) => token.id);
    const swapped = [ids[1], ids[0], ...ids.slice(2)] as number[];
    const checked = check(placeAll(game, swapped));
    expect(checked.phase).toBe('checked');
    expect(checked.score).toBe(ids.length - 2);
    expect(checked.slots[0]).toBeUndefined();
    expect(checked.slots[1]).toBeUndefined();
    expect(checked.locked).not.toContain(0);
    expect(unplace(checked, 2)).toBe(checked);
    expect(nextOrdena(checked)).toBe(checked);
    const fixed = check(placeAll(checked, [ids[0] as number, ids[1] as number]));
    expect(fixed.phase).toBe('correct');
  });

  it('accepts a repeated word in either of its places', () => {
    const sentence = 'El paraguas de mi hermano no es de tela.';
    const game = createOrdena(Math.random, {
      theme: LARGAS_THEME,
      rounds: [{ sentence, extras: [], extraCount: 0, source: 'prepared' }],
    });
    const ids = game.answer.map((token) => token.id);
    const deIds = game.answer.filter((token) => token.text === 'de').map((token) => token.id);
    const crossed = ids.map((id) =>
      id === deIds[0] ? (deIds[1] as number) : id === deIds[1] ? (deIds[0] as number) : id,
    );
    const placed = placeAll(game, crossed);
    expect(slotMarks(placed).every(Boolean)).toBe(true);
    expect(check(placed).phase).toBe('correct');
  });

  it('plays every round end to end and finishes on the last', () => {
    const rounds = ordenaRounds(theme.id, [], () => 0);
    let game = play(rounds);
    rounds.forEach((round, index) => {
      expect(game.level).toBe(index + 1);
      expect(game.sentence).toBe(round.sentence);
      const done = solve(game);
      if (index === rounds.length - 1) {
        expect(done.finished).toBe(true);
        expect(nextOrdena(done)).toBe(done);
      } else {
        expect(done.finished).toBe(false);
        game = nextOrdena(done);
      }
    });
  });

  it('keeps the sentence words in the pile when extras are dealt', () => {
    const game = createOrdena(() => 0, {
      theme: theme.id,
      rounds: [
        {
          sentence: 'La cena está lista.',
          extras: ['mesa', 'silla'],
          extraCount: 1,
          source: 'prepared',
        },
      ],
    });
    const own = game.shuffled.filter((token) => token.id < game.answer.length);
    expect(own).toHaveLength(game.answer.length);
    expect(game.shuffled).toHaveLength(game.answer.length + 1);
    expect(game.shuffled.some((token) => token.text === 'mesa')).toBe(true);
  });

  it('does not reorder the sentence words through extras', () => {
    const answer = tokenize('La cena está lista.');
    Array.from({ length: 10 }, () => dealPile(answer, ['mesa'], Math.random)).forEach((pile) => {
      const own = pile.filter((token) => token.id < answer.length);
      expect(texts(own)).not.toBe(texts(answer));
    });
  });
});
