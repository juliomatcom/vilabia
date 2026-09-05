import type { Phoneme } from '@/lib/g2p';

export const BASE_MS: Readonly<Record<Phoneme, number>> = {
  a: 150,
  e: 150,
  i: 140,
  o: 150,
  u: 140,
  j: 80,
  w: 80,
  p: 100,
  b: 100,
  t: 95,
  d: 95,
  k: 105,
  ɡ: 105,
  f: 140,
  θ: 140,
  s: 145,
  x: 140,
  tʃ: 150,
  ʝ: 110,
  ʎ: 110,
  m: 110,
  n: 95,
  ɲ: 115,
  l: 95,
  ɾ: 50,
  r: 145,
};

export const STRESS_FACTOR = 1.3;
export const LEAD_IN_MS = 200;
export const TAIL_MS = 300;
export const INTER_WORD_MS = 250;
