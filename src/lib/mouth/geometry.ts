import type { MouthShape } from './shape';

export type Ellipse = {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
};

export type Band = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Lines between the teeth, as one path. */
  readonly gaps: string;
};

export type MouthGeometry = {
  readonly upperLip: string;
  readonly lowerLip: string;
  readonly inner: string;
  readonly seam?: string;
  readonly seamWeight: number;
  readonly seamOpacity: number;
  readonly upperTeeth?: Band;
  readonly lowerTeeth?: Band;
  readonly tongueLow?: Ellipse;
  readonly tongueUp?: string;
  readonly tongueBack?: Ellipse;
  readonly tongueOut?: Ellipse;
  readonly cheeks?: string;
  readonly cheekOpacity: number;
};

const CX = 100;
const CY = 70;
/** Control-point factor that makes two cubics a half ellipse. */
const ELLIPSE = 0.5523;

const f = (value: number) => value.toFixed(2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Frame = {
  readonly halfWidth: number;
  readonly innerHalf: number;
  readonly cornerY: number;
  readonly top: number;
  readonly bottom: number;
  readonly upperThickness: number;
  readonly lowerThickness: number;
  readonly round: number;
};

const frameOf = (shape: MouthShape): Frame => {
  const halfWidth = 20 + 32 * shape.width + 2 * shape.puff;
  const height = shape.open * 44;
  const fuller = 1 + 0.2 * shape.round;
  return {
    halfWidth,
    innerHalf: Math.max(4, halfWidth * (1 - 0.22 * shape.round) - 2.5),
    cornerY: CY - 6 * shape.cornerLift,
    top: CY - height * 0.45,
    bottom: CY + height * 0.55,
    upperThickness: (6 + 12 * shape.upperLip) * (1 - 0.45 * shape.press) * fuller,
    lowerThickness:
      (7 + 14 * shape.lowerLip) * (1 - 0.4 * shape.press) * (1 - 0.35 * shape.lipTuck) * fuller,
    round: shape.round,
  };
};

/** Opening edge from one inner corner to the other through `edgeY`: a lens when flat, an ellipse when round. */
const edge = (frame: Frame, edgeY: number, from: -1 | 1): string => {
  const { innerHalf, cornerY, round } = frame;
  const rise = cornerY - edgeY;
  const start = CX + from * innerHalf;
  const shoulder = innerHalf * lerp(0.5, ELLIPSE, round);
  return [
    `C ${f(start)} ${f(cornerY - rise * ELLIPSE * round)} ${f(CX + from * shoulder)} ${f(edgeY)} ${f(CX)} ${f(edgeY)}`,
    `C ${f(CX - from * shoulder)} ${f(edgeY)} ${f(CX - from * innerHalf)} ${f(cornerY - rise * ELLIPSE * round)} ${f(CX - from * innerHalf)} ${f(cornerY)}`,
  ].join(' ');
};

const innerPath = (frame: Frame): string =>
  [
    `M ${f(CX - frame.innerHalf)} ${f(frame.cornerY)}`,
    edge(frame, frame.top, -1),
    edge(frame, frame.bottom, 1),
    'Z',
  ].join(' ');

const upperLipPath = (frame: Frame): string => {
  const { halfWidth, innerHalf, cornerY, top, upperThickness: t, round } = frame;
  const bow = Math.min(halfWidth * 0.3, 13) * (1 - 0.4 * round);
  const peak = top - t - 1;
  const dip = top - t * (0.7 + 0.2 * round);
  const lift = (cornerY - peak) * (0.55 + 0.35 * round);
  return [
    `M ${f(CX - halfWidth)} ${f(cornerY)}`,
    `C ${f(CX - halfWidth * 0.8)} ${f(cornerY - lift)} ${f(CX - bow * 1.9)} ${f(peak)} ${f(CX - bow)} ${f(peak)}`,
    `Q ${f(CX - bow * 0.35)} ${f(peak)} ${f(CX)} ${f(dip)}`,
    `Q ${f(CX + bow * 0.35)} ${f(peak)} ${f(CX + bow)} ${f(peak)}`,
    `C ${f(CX + bow * 1.9)} ${f(peak)} ${f(CX + halfWidth * 0.8)} ${f(cornerY - lift)} ${f(CX + halfWidth)} ${f(cornerY)}`,
    `L ${f(CX + innerHalf)} ${f(cornerY)}`,
    edge(frame, top, 1),
    'Z',
  ].join(' ');
};

const lowerLipPath = (frame: Frame): string => {
  const { halfWidth, innerHalf, cornerY, bottom, lowerThickness: t, round } = frame;
  const low = bottom + t;
  const drop = (low - cornerY) * (0.6 + 0.3 * round);
  return [
    `M ${f(CX + halfWidth)} ${f(cornerY)}`,
    `C ${f(CX + halfWidth * 0.85)} ${f(cornerY + drop)} ${f(CX + halfWidth * 0.5)} ${f(low)} ${f(CX)} ${f(low)}`,
    `C ${f(CX - halfWidth * 0.5)} ${f(low)} ${f(CX - halfWidth * 0.85)} ${f(cornerY + drop)} ${f(CX - halfWidth)} ${f(cornerY)}`,
    `L ${f(CX - innerHalf)} ${f(cornerY)}`,
    edge(frame, bottom, -1),
    'Z',
  ].join(' ');
};

const gapsPath = (offsets: readonly number[], limit: number, y: number, height: number): string =>
  offsets
    .flatMap((offset) => (offset === 0 ? [0] : [-offset, offset]))
    .filter((offset) => Math.abs(offset) < limit)
    .map((offset) => `M ${f(CX + offset)} ${f(y)} L ${f(CX + offset)} ${f(y + height)}`)
    .join(' ');

const UPPER_GAPS = [0, 9, 17, 24, 30, 36, 42];
const LOWER_GAPS = [5, 11, 17, 23, 29, 35];

export const toGeometry = (shape: MouthShape): MouthGeometry => {
  const frame = frameOf(shape);
  const { innerHalf, top, bottom } = frame;
  const height = bottom - top;
  const mid = (top + bottom) / 2;
  const upperHeight = shape.upperTeeth * Math.min(height * 0.6 + 3, 12);
  const lowerHeight = shape.lowerTeeth * Math.min(height * 0.5 + 3, 9);
  const contact = Math.max(0, 1 - shape.open / 0.08);
  const tipY = lerp(bottom, top + upperHeight + 1, shape.tongueUp);
  const tongueWidth = innerHalf * 0.5 * (0.5 + 0.5 * shape.tongueUp);
  const outer = frame.halfWidth + 7;

  return {
    upperLip: upperLipPath(frame),
    lowerLip: lowerLipPath(frame),
    inner: innerPath(frame),
    ...(contact > 0.02
      ? {
          seam: [
            `M ${f(CX - frame.halfWidth)} ${f(frame.cornerY)}`,
            `L ${f(CX - innerHalf)} ${f(frame.cornerY)}`,
            edge(frame, top, -1),
            `L ${f(CX + frame.halfWidth)} ${f(frame.cornerY)}`,
          ].join(' '),
        }
      : {}),
    seamWeight: 1 + shape.press * 2.6,
    seamOpacity: contact * (0.45 + shape.press * 0.5),
    ...(upperHeight > 0.5
      ? {
          upperTeeth: {
            x: CX - innerHalf,
            y: top - 2,
            width: innerHalf * 2,
            height: upperHeight + 2,
            gaps: gapsPath(UPPER_GAPS, innerHalf, top - 2, upperHeight + 2),
          },
        }
      : {}),
    ...(lowerHeight > 0.5
      ? {
          lowerTeeth: {
            x: CX - innerHalf,
            y: bottom - lowerHeight,
            width: innerHalf * 2,
            height: lowerHeight + 2,
            gaps: gapsPath(LOWER_GAPS, innerHalf, bottom - lowerHeight, lowerHeight + 2),
          },
        }
      : {}),
    ...(shape.tongueLow > 0.02 && height > 2
      ? {
          tongueLow: {
            cx: CX,
            cy: bottom,
            rx: innerHalf * 0.7 * Math.sqrt(shape.tongueLow),
            ry: height * 0.35 * shape.tongueLow,
          },
        }
      : {}),
    ...(shape.tongueUp > 0.02 && height > 2
      ? {
          tongueUp: [
            `M ${f(CX - tongueWidth)} ${f(bottom + 2)}`,
            `C ${f(CX - tongueWidth)} ${f(lerp(bottom, tipY, 0.5))} ${f(CX - tongueWidth * 0.4)} ${f(tipY)} ${f(CX)} ${f(tipY)}`,
            `C ${f(CX + tongueWidth * 0.4)} ${f(tipY)} ${f(CX + tongueWidth)} ${f(lerp(bottom, tipY, 0.5))} ${f(CX + tongueWidth)} ${f(bottom + 2)}`,
            'Z',
          ].join(' '),
        }
      : {}),
    ...(shape.tongueBack > 0.02 && height > 2
      ? {
          tongueBack: {
            cx: CX,
            cy: bottom,
            rx: innerHalf * 0.85 * Math.sqrt(shape.tongueBack),
            ry: height * 0.65 * shape.tongueBack,
          },
        }
      : {}),
    ...(shape.tongueOut > 0.02 && height > 1
      ? {
          tongueOut: {
            cx: CX,
            cy: mid + height * 0.08,
            rx: innerHalf * 0.55 * (0.4 + 0.6 * shape.tongueOut),
            ry: Math.max(1.5, height * 0.32) * shape.tongueOut,
          },
        }
      : {}),
    ...(shape.puff > 0.05
      ? {
          cheeks: [-1, 1]
            .flatMap((side) => [0, 5].map((step) => ({ side, x: CX + side * (outer + step) })))
            .map(
              ({ side, x }) =>
                `M ${f(x)} ${f(CY - 10)} Q ${f(x + side * 5)} ${f(CY)} ${f(x)} ${f(CY + 10)}`,
            )
            .join(' '),
        }
      : {}),
    cheekOpacity: Math.min(1, shape.puff) * 0.8,
  };
};
