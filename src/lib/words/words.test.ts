import { WORDS, sequenceOf } from './index';

describe('word bank', () => {
  it('is large enough that a level rarely repeats a set', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(1000);
  });

  it('holds no duplicates', () => {
    expect(new Set(WORDS).size).toBe(WORDS.length);
  });

  it('spells every word with graphemes the g2p accepts', () => {
    expect(WORDS.filter((word) => !/^[a-záéíóúüñ]+$/u.test(word))).toEqual([]);
  });

  it('maps every word to a non-empty viseme sequence', () => {
    expect(WORDS.filter((word) => sequenceOf(word).length === 0)).toEqual([]);
  });
});
