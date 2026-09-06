import { DISTINCION, toPhonemes } from '@/lib/g2p';
import { toVisemeCodes, type Viseme } from '@/lib/viseme';

export const sequenceOf = (word: string): readonly Viseme[] =>
  toVisemeCodes(toPhonemes(word, DISTINCION));
