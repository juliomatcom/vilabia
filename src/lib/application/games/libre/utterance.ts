import type { Phoneme } from '@/lib/domain/g2p';
import { ALPHABET } from '@/lib/domain/viseme';

export type Utterance =
  | { readonly kind: 'empty' }
  | { readonly kind: 'mute' }
  | {
      readonly kind: 'clip';
      readonly text: string;
      readonly voiced: boolean;
      readonly sounds?: readonly Phoneme[];
      readonly holdMs?: number;
    };

const VOWELS: readonly Phoneme[] = ['a', 'e', 'i', 'o', 'u'];
const ACCENTED: Readonly<Record<string, string>> = {
  á: 'a',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ü: 'u',
};
const VOWEL_HOLD_MS = 2500;
const SOUND_HOLD_MS = 1500;
const SOUNDABLE = /[a-záéíóúüñ]/u;

export const toUtterance = (input: string): Utterance => {
  const text = input.trim().normalize('NFC');
  if (text.length === 0) return { kind: 'empty' };
  const lower = text.toLocaleLowerCase('es');
  const plain = ACCENTED[lower] ?? lower;
  const entry = ALPHABET.find(({ letter }) => letter.toLocaleLowerCase('es') === plain);
  if (entry !== undefined) {
    if (entry.sounds.length === 0) return { kind: 'mute' };
    const isVowel =
      entry.sounds.length === 1 &&
      entry.sounds[0] !== undefined &&
      VOWELS.includes(entry.sounds[0]);
    return {
      kind: 'clip',
      text: entry.letter.toLocaleLowerCase('es'),
      voiced: false,
      sounds: entry.sounds,
      holdMs: isVowel ? VOWEL_HOLD_MS : SOUND_HOLD_MS * entry.sounds.length,
    };
  }
  if (!SOUNDABLE.test(lower)) return { kind: 'empty' };
  return { kind: 'clip', text, voiced: true };
};
