import { PHONEMES } from '@/lib/g2p';
import { layersAt, type CrossfadeOptions } from '@/lib/render';
import type { TimelineEntry } from '@/lib/timing';
import { VISEME_OF, type Viseme } from '@/lib/viseme';
import {
  REST_SHAPE,
  SHAPES,
  SHAPE_KEYS,
  exaggerate,
  weightedSum,
  type MouthShape,
  type Sound,
} from './shape';

export {
  SHAPES,
  SHAPE_KEYS,
  SHAPE_RANGE,
  REST_SHAPE,
  SMILE_SHAPE,
  blend,
  exaggerate,
} from './shape';
export type { MouthShape, ShapeKey, Sound } from './shape';
export { toGeometry } from './geometry';
export type { MouthGeometry, Band, Ellipse } from './geometry';

export type ShapeTable = Readonly<Record<Sound, MouthShape>>;

export const SOUNDS: readonly Sound[] = ['REST', ...PHONEMES];

/** The sounds one viseme groups, in inventory order. */
export const soundsOf = (viseme: Viseme): readonly Sound[] =>
  viseme === 'REST' ? ['REST'] : PHONEMES.filter((phoneme) => VISEME_OF[phoneme] === viseme);

/** The shape that stands for a whole viseme where only one can be shown: its first sound's. */
export const shapeOfViseme = (viseme: Viseme, table: ShapeTable = SHAPES): MouthShape =>
  table[soundsOf(viseme)[0]!];

export type MouthOptions = CrossfadeOptions & {
  readonly exaggeration?: number;
  readonly shapes?: ShapeTable;
};

export const shapeAt = (
  timeline: readonly TimelineEntry[],
  elapsedMs: number,
  { crossfadeMs, exaggeration = 1, shapes: table = SHAPES }: MouthOptions = {},
): MouthShape => {
  const layers = layersAt(timeline, elapsedMs, { crossfadeMs });
  const shape =
    layers.length === 0
      ? REST_SHAPE
      : weightedSum(
          layers.map((layer) => ({ shape: table[layer.phoneme ?? 'REST'], weight: layer.opacity })),
        );
  return exaggeration === 1 ? shape : exaggerate(shape, exaggeration);
};

export const soundAt = (timeline: readonly TimelineEntry[], elapsedMs: number): Sound =>
  timeline.find((entry) => elapsedMs >= entry.startMs && elapsedMs < entry.endMs)?.phoneme ??
  'REST';

export const toCsv = (table: ShapeTable): string =>
  [
    ['sound', ...SHAPE_KEYS].join(','),
    ...SOUNDS.map((sound) =>
      [sound, ...SHAPE_KEYS.map((key) => table[sound][key].toFixed(2))].join(','),
    ),
  ].join('\n');
