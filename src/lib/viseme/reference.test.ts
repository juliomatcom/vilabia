import { PHONEMES } from '@/lib/g2p';
import { VISEMES, visemeOf } from './index';
import {
  VISEME_DISPLAY_ORDER,
  VISEME_NAME_ES,
  VISEME_LETTERS,
  VISEME_MOUTH,
  VISEME_EXAMPLE,
  soundsFor,
} from './reference';

describe('viseme reference', () => {
  it('describes every code in the inventory', () => {
    VISEMES.forEach((viseme) => {
      expect(VISEME_LETTERS[viseme]).toBeDefined();
      expect(VISEME_MOUTH[viseme].length).toBeGreaterThan(0);
      expect(VISEME_NAME_ES[viseme].length).toBeGreaterThan(0);
    });
  });

  it('names REST in Spanish', () => {
    expect(VISEME_NAME_ES.REST).toBe('Reposo');
  });

  it('orders the legend as reposo, then the five vowels, then consonants', () => {
    expect([...VISEME_DISPLAY_ORDER].sort()).toEqual([...VISEMES].sort());
    expect(VISEME_DISPLAY_ORDER.slice(0, 6)).toEqual(['REST', 'A', 'E', 'I', 'O', 'U']);
  });

  it('gives letters and a worked example to every code except REST', () => {
    VISEMES.filter((viseme) => viseme !== 'REST').forEach((viseme) => {
      expect(VISEME_LETTERS[viseme].length).toBeGreaterThan(0);
      expect(VISEME_EXAMPLE[viseme].length).toBeGreaterThan(0);
    });
    expect(VISEME_LETTERS.REST).toEqual([]);
    expect(VISEME_EXAMPLE.REST).toBe('');
  });

  it('lists the sounds that actually map to each code', () => {
    VISEMES.forEach((viseme) => {
      const expected = PHONEMES.filter((phoneme) => visemeOf(phoneme) === viseme).map(
        (p) => `/${p}/`,
      );
      expect(soundsFor(viseme)).toEqual(expected);
    });
  });

  it('covers the bilabial homophenes on one row', () => {
    expect(soundsFor('BILABIAL')).toEqual(['/p/', '/b/', '/m/']);
    expect(VISEME_LETTERS.BILABIAL).toEqual(['p', 'b', 'm']);
  });
});
