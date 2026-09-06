import { layersAt, type CrossfadeOptions } from '@/lib/render';
import type { TimelineEntry } from '@/lib/timing';
import type { Viseme } from '@/lib/viseme';
import { VISEMES } from '@/lib/viseme';
import { REST_SHAPE, SHAPES, SHAPE_KEYS, exaggerate, type MouthShape } from './shape';

export { SHAPES, SHAPE_KEYS, REST_SHAPE, SMILE_SHAPE, blend, exaggerate } from './shape';
export type { MouthShape } from './shape';
export { toGeometry } from './geometry';
export type { MouthGeometry, Band, Ellipse } from './geometry';

export type MouthOptions = CrossfadeOptions & {
  readonly exaggeration?: number;
  readonly shapes?: Readonly<Record<Viseme, MouthShape>>;
};

const weightedSum = (
  shapes: readonly { readonly shape: MouthShape; readonly weight: number }[],
): MouthShape =>
  Object.fromEntries(
    SHAPE_KEYS.map((key) => [
      key,
      shapes.reduce((total, { shape, weight }) => total + shape[key] * weight, 0),
    ]),
  ) as MouthShape;

export const shapeAt = (
  timeline: readonly TimelineEntry[],
  elapsedMs: number,
  { crossfadeMs, exaggeration = 1, shapes: table = SHAPES }: MouthOptions = {},
): MouthShape => {
  const layers = layersAt(timeline, elapsedMs, { crossfadeMs });
  const shape =
    layers.length === 0
      ? REST_SHAPE
      : weightedSum(layers.map((layer) => ({ shape: table[layer.viseme], weight: layer.opacity })));
  return exaggeration === 1 ? shape : exaggerate(shape, exaggeration);
};

export const toCsv = (table: Readonly<Record<Viseme, MouthShape>>): string =>
  [
    ['viseme', ...SHAPE_KEYS].join(','),
    ...VISEMES.map((viseme) =>
      [viseme, ...SHAPE_KEYS.map((key) => table[viseme][key].toFixed(2))].join(','),
    ),
  ].join('\n');
