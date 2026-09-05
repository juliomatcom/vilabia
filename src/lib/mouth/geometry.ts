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
};

export type MouthGeometry = {
  readonly viewBox: string;
  readonly lips: string;
  readonly inner: string;
  readonly upperTeeth?: Band;
  readonly lowerTeeth?: Band;
  readonly tuckedTeeth?: Band;
  readonly tongueInside?: Ellipse;
  readonly tongueOut?: Ellipse;
  readonly protrusion: number;
  readonly lipBand: number;
  readonly jaw: number;
};

const CX = 100;
const CY = 70;

const arc = (halfWidth: number, up: number, down: number): string =>
  `M ${CX - halfWidth} ${CY} Q ${CX} ${CY - up * 2} ${CX + halfWidth} ${CY} Q ${CX} ${CY + down * 2} ${CX - halfWidth} ${CY} Z`;

export const toGeometry = (shape: MouthShape): MouthGeometry => {
  const spread = 30 + shape.width * 34;
  const halfWidth = spread * (1 - shape.round * 0.55);
  const half = shape.open * 26;
  const lip = 5 + shape.lipThickness * 11;

  const inner = arc(halfWidth, half, half * 0.85);
  const lips = arc(halfWidth + lip * 0.4, half + lip, half * 0.85 + lip * 0.9);

  const teethWidth = halfWidth * 1.6;
  const upperHeight = shape.upperTeeth * Math.min(half, 13);
  const lowerHeight = shape.lowerTeeth * Math.min(half, 10);
  const tongueVisible = shape.tongue > 0.25 && shape.tongue < 0.8;
  const tongueOut = shape.tongue >= 0.8;

  return {
    viewBox: '0 0 200 140',
    lips,
    inner,
    ...(upperHeight > 0.5
      ? {
          upperTeeth: {
            x: CX - teethWidth / 2,
            y: CY - half,
            width: teethWidth,
            height: upperHeight,
          },
        }
      : {}),
    ...(lowerHeight > 0.5
      ? {
          lowerTeeth: {
            x: CX - teethWidth / 2,
            y: CY + half * 0.85 - lowerHeight,
            width: teethWidth,
            height: lowerHeight,
          },
        }
      : {}),
    ...(shape.lipTuck > 0.5
      ? {
          tuckedTeeth: {
            x: CX - halfWidth * 0.75,
            y: CY - 3 - shape.lipTuck * 2,
            width: halfWidth * 1.5,
            height: 3 + shape.lipTuck * 3,
          },
        }
      : {}),
    ...(tongueVisible
      ? {
          tongueInside: {
            cx: CX,
            cy: CY + half * 0.4,
            rx: halfWidth * 0.62,
            ry: Math.max(3, half * 0.5),
          },
        }
      : {}),
    ...(tongueOut
      ? {
          tongueOut: {
            cx: CX,
            cy: CY + half * 0.1,
            rx: halfWidth * 0.5,
            ry: Math.max(6, half * 0.55 + 5),
          },
        }
      : {}),
    protrusion: shape.round,
    lipBand: lip,
    jaw: shape.open,
  };
};
