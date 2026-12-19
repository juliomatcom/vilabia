import { articulate } from '@/lib/application/articulation';
import type { Letter } from '@/lib/domain/viseme';
import { ALPHABET } from '@/lib/domain/viseme';
import { toUtterance } from './utterance';

const vowel = (entry: Letter): boolean =>
  entry.sounds.length === 1 && ['a', 'e', 'i', 'o', 'u'].includes(entry.sounds[0] as string);

const holdOf = (entry: Letter): number => (vowel(entry) ? 2500 : 1500 * entry.sounds.length);

const clipOf = (input: string) => {
  const utterance = toUtterance(input);
  if (utterance.kind !== 'clip') throw new Error(`${input} is not a clip`);
  return articulate(utterance.text, {
    sounds: utterance.sounds,
    holdMs: utterance.holdMs,
  });
};

describe('toUtterance', () => {
  it.each(['a', 'A', 'á', 'Á', 'e', 'é', 'i', 'í', 'o', 'ó', 'u', 'ú', 'ü', 'Ü'])(
    'treats the lone vowel %s as a 2500 ms silent clip',
    (input) => {
      const utterance = toUtterance(input);

      expect(utterance.kind).toBe('clip');
      if (utterance.kind === 'clip') {
        expect(utterance.holdMs).toBe(2500);
        expect(utterance.voiced).toBe(false);
        expect(utterance.sounds).toHaveLength(1);
        expect(utterance.text).toHaveLength(1);
      }
    },
  );

  it('maps accented vowels to their plain vowel', () => {
    const accents: readonly (readonly [string, string])[] = [
      ['á', 'a'],
      ['é', 'e'],
      ['í', 'i'],
      ['ó', 'o'],
      ['ú', 'u'],
      ['ü', 'u'],
    ];
    accents.forEach(([accented, plain]) => {
      expect(toUtterance(accented)).toEqual(toUtterance(plain));
      expect(toUtterance(accented.toUpperCase())).toEqual(toUtterance(plain.toUpperCase()));
    });
  });

  it.each(['h', 'H', ' h '])('treats the lone h %s as mute', (input) => {
    expect(toUtterance(input)).toEqual({ kind: 'mute' });
  });

  it('keeps ñ as ñ with its own sound', () => {
    const utterance = toUtterance('ñ');
    expect(utterance).toEqual({
      kind: 'clip',
      text: 'ñ',
      voiced: false,
      sounds: ['ɲ'],
      holdMs: 1500,
    });
    expect(toUtterance('Ñ')).toEqual(utterance);
  });

  it.each(ALPHABET.filter((entry) => entry.sounds.length > 0))(
    'maps $letter to its own ALPHABET sounds and holdMs',
    (entry) => {
      const utterance = toUtterance(entry.letter);

      expect(utterance.kind).toBe('clip');
      if (utterance.kind !== 'clip') return;
      expect(utterance.sounds).toBe(entry.sounds);
      expect(utterance.voiced).toBe(false);
      expect(utterance.holdMs).toBe(holdOf(entry));
      expect(utterance.text).toBe(entry.letter.toLocaleLowerCase('es'));
    },
  );

  it('gives every letter except H its exact timeline phonemes and holdMs at speeds 0.5, 1 and 2', () => {
    ALPHABET.filter((entry) => entry.sounds.length > 0).forEach((entry) => {
      const utterance = toUtterance(entry.letter);
      if (utterance.kind !== 'clip') throw new Error(`${entry.letter} is not a clip`);
      [0.5, 1, 2].forEach((speed) => {
        const clip = articulate(utterance.text, {
          speed,
          sounds: utterance.sounds,
          holdMs: utterance.holdMs,
        });
        const sounded = clip.timeline.filter((line) => line.viseme !== 'REST');
        expect(sounded.map((line) => line.phoneme)).toEqual([...entry.sounds]);
        expect(sounded.reduce((total, line) => total + (line.endMs - line.startMs), 0)).toBe(
          utterance.holdMs,
        );
      });
    });
  });

  it('shows both mouths in order for C, G, R, X and Y', () => {
    const pairs: readonly (readonly [string, readonly string[]])[] = [
      ['C', ['k', 'θ']],
      ['G', ['ɡ', 'x']],
      ['R', ['ɾ', 'r']],
      ['X', ['k', 's']],
      ['Y', ['ʝ', 'i']],
    ];
    pairs.forEach(([letter, sounds]) => {
      const utterance = toUtterance(letter);
      if (utterance.kind !== 'clip') throw new Error(`${letter} is not a clip`);
      expect(utterance.sounds).toEqual(sounds);
      const clip = articulate(utterance.text, {
        sounds: utterance.sounds,
        holdMs: utterance.holdMs,
      });
      expect(
        clip.timeline.filter((line) => line.viseme !== 'REST').map((line) => line.phoneme),
      ).toEqual(sounds);
    });
  });

  it('gives the same clip from typing b, B or ch as from the ALPHABET button', () => {
    const b = ALPHABET.find((entry) => entry.letter === 'B');
    const ch = ALPHABET.find((entry) => entry.letter === 'CH');
    expect(b).toBeDefined();
    expect(ch).toBeDefined();
    expect(toUtterance('b')).toEqual(toUtterance('B'));
    expect(toUtterance('ch')).toEqual(toUtterance('CH'));
    expect(toUtterance('B')).toEqual(toUtterance(b?.letter ?? ''));
    expect(toUtterance('ch')).toEqual(toUtterance(ch?.letter ?? ''));
    expect(clipOf('b')).toEqual(clipOf('B'));
    expect(clipOf('B')).toEqual(clipOf(b?.letter ?? ''));
    expect(clipOf('ch')).toEqual(clipOf(ch?.letter ?? ''));
  });

  it.each(['', '   ', '...', '¡!', '123', '😀'])('treats %j as empty', (input) => {
    expect(toUtterance(input)).toEqual({ kind: 'empty' });
  });

  it('keeps a word or sentence trimmed and voiced', () => {
    expect(toUtterance('  hola  ')).toEqual({ kind: 'clip', text: 'hola', voiced: true });
    expect(toUtterance('  Me llamo Ana. ')).toEqual({
      kind: 'clip',
      text: 'Me llamo Ana.',
      voiced: true,
    });
  });
});
