import type { Phoneme } from '@/lib/g2p';

export const BASE_MS: Readonly<Record<Phoneme, number>> = {
  a: 110,
  e: 110,
  i: 105,
  o: 110,
  u: 105,
  j: 60,
  w: 60,
  p: 75,
  b: 75,
  t: 70,
  d: 70,
  k: 80,
  ɡ: 80,
  f: 110,
  θ: 110,
  s: 115,
  x: 110,
  tʃ: 120,
  ʝ: 80,
  ʎ: 80,
  m: 80,
  n: 75,
  ɲ: 85,
  l: 70,
  ɾ: 30,
  r: 85,
};

export const STRESS_FACTOR = 1.25;
export const LEAD_IN_MS = 150;
export const TAIL_MS = 250;
