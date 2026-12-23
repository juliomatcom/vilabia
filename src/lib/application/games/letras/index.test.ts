import { spellNumber } from '@/lib/domain/words/numbers';
import {
  advance,
  createRound,
  hasMoreHints,
  hint,
  isRight,
  slotsOf,
  submit,
  wordOf,
  type WordRound,
} from '.';

const first = () => 0;

const hinted = (round: WordRound, times: number): WordRound =>
  Array.from({ length: times }).reduce<WordRound>((current) => hint(current), round);

const shown = (round: WordRound): string =>
  slotsOf(round)
    .map((slot) => (slot.gap ? ' ' : (slot.letter ?? '_')))
    .join('');

describe('letra a letra', () => {
  it('walks a topic from its easiest word, resuming at the saved level', () => {
    expect(wordOf(createRound('dias', first))).toBe('lunes');
    expect(wordOf(createRound('dias', first, 3))).toBe('sábado');
    expect(wordOf(createRound('dias', first, 99))).toBe('miércoles');
  });

  it('ignores capitals, accents and punctuation but not the ñ', () => {
    expect(isRight('París', ' paris. ')).toBe(true);
    expect(isRight('España', 'ESPAÑA')).toBe(true);
    expect(isRight('España', 'Espana')).toBe(false);
    expect(isRight('Buenos Aires', 'buenos   aires')).toBe(true);
  });

  it('uncovers one more letter with each hint, and nothing before the first', () => {
    const round = createRound('paises', first);
    expect(slotsOf(round)).toEqual([]);
    expect(shown(hint(round))).toBe('C___');
    expect(shown(hinted(round, 2))).toBe('Cu__');
    expect(shown(hinted(round, 9))).toBe('Cuba');
    expect(hasMoreHints(hinted(round, 4))).toBe(false);
  });

  it('keeps the gap of a two-word name and does not spend a hint on it', () => {
    const round = createRound('capitales', first, 13);
    expect(shown(hinted(round, 6))).toBe('Buenos _____');
    expect(shown(hinted(round, 7))).toBe('Buenos A____');
  });

  it('stays on a word until it is written', () => {
    const round = createRound('dias', first);
    expect(submit(round, '   ')).toBe(round);
    const missed = submit(round, 'martes');
    expect(missed.phase).toBe('missed');
    expect(advance(missed)).toBe(missed);
    const next = advance(submit(missed, 'lunes'));
    expect(next).toMatchObject({ index: 1, hints: 0, phase: 'playing' });
  });

  it('finishes after the last word', () => {
    const last = createRound('dias', first, 7);
    expect(advance(submit(last, 'miercoles')).finished).toBe(true);
  });

  it('draws ten numbers between 0 and 1000, small ones first, and keeps them for the session', () => {
    const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const round = createRound('numeros', rng(7));
    const values = round.topic.words.map((word) =>
      Array.from({ length: 1001 }, (_, value) => value).find(
        (value) => spellNumber(value) === word,
      )!,
    );
    expect(new Set(values).size).toBe(10);
    values.slice(0, 3).forEach((value) => expect(value).toBeLessThanOrEqual(20));
    values.slice(3, 6).forEach((value) => expect(value).toBeLessThan(100));
    values.slice(6).forEach((value) => expect(value).toBeGreaterThanOrEqual(100));
    expect(createRound('numeros', rng(8)).topic.words).not.toEqual(round.topic.words);
    expect(advance(submit(round, String(values[0]))).topic).toBe(round.topic);
  });

  it('takes a number in words or in figures', () => {
    expect(isRight('cuarenta y siete', '47')).toBe(true);
    expect(isRight('cuarenta y siete', 'Cuarenta y siete')).toBe(true);
    expect(isRight('cero', '0')).toBe(true);
    expect(isRight('cuarenta y siete', '74')).toBe(false);
    expect(isRight('Cuba', '5')).toBe(false);
  });
});
