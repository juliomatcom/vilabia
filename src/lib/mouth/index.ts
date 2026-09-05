import { layersAt, type CrossfadeOptions } from '@/lib/render';
import type { TimelineEntry } from '@/lib/timing';
import { REST_SHAPE, SHAPES, SHAPE_KEYS, exaggerate, type MouthShape } from './shape';

export { SHAPES, SHAPE_KEYS, REST_SHAPE, blend, exaggerate } from './shape';
export type { MouthShape } from './shape';
export { toGeometry } from './geometry';
export type { MouthGeometry, Band, Ellipse } from './geometry';

export type MouthOptions = CrossfadeOptions & {
  readonly exaggeration?: number;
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
  { crossfadeMs, exaggeration = 1 }: MouthOptions = {},
): MouthShape => {
  const layers = layersAt(timeline, elapsedMs, { crossfadeMs });
  const shape =
    layers.length === 0
      ? REST_SHAPE
      : weightedSum(
          layers.map((layer) => ({ shape: SHAPES[layer.viseme], weight: layer.opacity })),
        );
  return exaggeration === 1 ? shape : exaggerate(shape, exaggeration);
};
