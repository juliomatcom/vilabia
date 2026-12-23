import { spellNumber } from './numbers';

describe('spellNumber', () => {
  it.each([
    [0, 'cero'],
    [16, 'dieciséis'],
    [22, 'veintidós'],
    [30, 'treinta'],
    [47, 'cuarenta y siete'],
    [100, 'cien'],
    [101, 'ciento uno'],
    [500, 'quinientos'],
    [736, 'setecientos treinta y seis'],
    [999, 'novecientos noventa y nueve'],
    [1000, 'mil'],
  ])('writes %i', (value, words) => {
    expect(spellNumber(value)).toBe(words);
  });
});
