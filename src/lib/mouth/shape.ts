import type { Viseme } from '@/lib/viseme';

export type MouthShape = {
  readonly open: number;
  readonly width: number;
  readonly round: number;
  readonly upperTeeth: number;
  readonly lowerTeeth: number;
  readonly tongue: number;
  readonly lipTuck: number;
  readonly lipThickness: number;
  readonly press: number;
};

export const SHAPE_KEYS = [
  'open',
  'width',
  'round',
  'upperTeeth',
  'lowerTeeth',
  'tongue',
  'lipTuck',
  'lipThickness',
  'press',
] as const satisfies readonly (keyof MouthShape)[];

export const REST_SHAPE: MouthShape = {
  open: 0,
  width: 0.4,
  round: 0,
  upperTeeth: 0,
  lowerTeeth: 0,
  tongue: 0,
  lipTuck: 0,
  lipThickness: 0.2,
  press: 0,
};

export const SMILE_SHAPE: MouthShape = {
  ...REST_SHAPE,
  width: 0.75,
  lipThickness: 0.15,
};

export const SHAPES: Readonly<Record<Viseme, MouthShape>> = {
  REST: REST_SHAPE,
  BILABIAL: { ...REST_SHAPE, width: 0.3, lipThickness: 0.3, press: 1 },
  LABIODENTAL: { ...REST_SHAPE, open: 0.06, upperTeeth: 0.5, lipTuck: 0.9, press: 0.4 },
  INTERDENTAL: { ...REST_SHAPE, open: 0.22, width: 0.45, upperTeeth: 0.5, tongue: 1 },
  DENTAL: { ...REST_SHAPE, open: 0.2, width: 0.45, upperTeeth: 0.55, tongue: 0.55 },
  SIBILANT: {
    ...REST_SHAPE,
    open: 0.12,
    width: 0.6,
    upperTeeth: 0.8,
    lowerTeeth: 0.6,
    lipThickness: 0.1,
  },
  POSTALVEOLAR: {
    ...REST_SHAPE,
    open: 0.25,
    width: 0.25,
    round: 0.8,
    upperTeeth: 0.5,
    lowerTeeth: 0.35,
    lipThickness: 0.8,
  },
  PALATAL: {
    ...REST_SHAPE,
    open: 0.25,
    width: 0.68,
    upperTeeth: 0.45,
    tongue: 0.45,
    lipThickness: 0.1,
  },
  VELAR: { ...REST_SHAPE, open: 0.25, upperTeeth: 0.35 },
  A: {
    ...REST_SHAPE,
    open: 1,
    width: 0.55,
    upperTeeth: 0.45,
    lowerTeeth: 0.3,
    tongue: 0.3,
    lipThickness: 0.3,
  },
  E: {
    ...REST_SHAPE,
    open: 0.45,
    width: 0.8,
    upperTeeth: 0.4,
    lowerTeeth: 0.2,
    lipThickness: 0.1,
  },
  I: {
    ...REST_SHAPE,
    open: 0.2,
    width: 1,
    upperTeeth: 0.6,
    lowerTeeth: 0.35,
    lipThickness: 0,
  },
  O: { ...REST_SHAPE, open: 0.6, width: 0.15, round: 0.8, lipThickness: 0.7 },
  U: { ...REST_SHAPE, open: 0.3, width: 0, round: 1, lipThickness: 1 },
};

const lerp = (a: number, b: number, t: number): number => a * (1 - t) + b * t;

export const blend = (a: MouthShape, b: MouthShape, t: number): MouthShape =>
  Object.fromEntries(SHAPE_KEYS.map((key) => [key, lerp(a[key], b[key], t)])) as MouthShape;

export const exaggerate = (shape: MouthShape, factor: number): MouthShape =>
  Object.fromEntries(
    SHAPE_KEYS.map((key) => [
      key,
      Math.max(0, Math.min(1, REST_SHAPE[key] + (shape[key] - REST_SHAPE[key]) * factor)),
    ]),
  ) as MouthShape;
