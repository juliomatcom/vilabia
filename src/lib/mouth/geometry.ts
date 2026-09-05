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
  readonly upperLip: string;
  readonly lowerLip: string;
  readonly inner: string;
  readonly seam?: string;
  readonly seamWeight: number;
  readonly seamOpacity: number;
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

const upperLipPath = (halfWidth: number, aperture: number, thickness: number, press: number) => {
  const peak = CY - aperture - thickness;
  const bow = CY - aperture - thickness * (0.55 + press * 0.3);
  const shoulder = Math.min(halfWidth * 0.28, 16);
  return [
    `M ${CX - halfWidth} ${CY - aperture * 0.15}`,
    `C ${CX - halfWidth * 0.62} ${peak} ${CX - shoulder * 1.5} ${peak} ${CX - shoulder} ${peak + thickness * 0.12}`,
    `Q ${CX} ${bow} ${CX + shoulder} ${peak + thickness * 0.12}`,
    `C ${CX + shoulder * 1.5} ${peak} ${CX + halfWidth * 0.62} ${peak} ${CX + halfWidth} ${CY - aperture * 0.15}`,
    `Q ${CX} ${CY - aperture * 2} ${CX - halfWidth} ${CY - aperture * 0.15}`,
    'Z',
  ].join(' ');
};

const lowerLipPath = (halfWidth: number, aperture: number, thickness: number) => {
  const drop = CY + aperture * 0.85 + thickness;
  return [
    `M ${CX - halfWidth} ${CY + aperture * 0.1}`,
    `Q ${CX} ${drop + thickness * 0.9} ${CX + halfWidth} ${CY + aperture * 0.1}`,
    `Q ${CX} ${CY + aperture * 1.7} ${CX - halfWidth} ${CY + aperture * 0.1}`,
    'Z',
  ].join(' ');
};

const innerPath = (halfWidth: number, aperture: number) =>
  `M ${CX - halfWidth} ${CY} Q ${CX} ${CY - aperture * 2} ${CX + halfWidth} ${CY} Q ${CX} ${CY + aperture * 1.7} ${CX - halfWidth} ${CY} Z`;

const seamPath = (halfWidth: number, press: number) =>
  `M ${CX - halfWidth} ${CY - 2.5} Q ${CX} ${CY - 0.5 + press * 2} ${CX + halfWidth} ${CY - 2.5}`;

export const toGeometry = (shape: MouthShape): MouthGeometry => {
  const spread = 26 + shape.width * 34;
  const halfWidth = spread * (1 - shape.round * 0.55) * (1 + shape.press * 0.1);
  const aperture = shape.open * 26;
  const band = (8 + shape.lipThickness * 12) * (1 - shape.press * 0.4);

  const teethWidth = halfWidth * 1.6;
  const upperHeight = shape.upperTeeth * Math.min(aperture, 13);
  const lowerHeight = shape.lowerTeeth * Math.min(aperture, 10);

  const contact = Math.max(0, 1 - shape.open / 0.14);

  return {
    viewBox: '0 0 200 140',
    upperLip: upperLipPath(halfWidth, aperture, band, shape.press),
    lowerLip: lowerLipPath(halfWidth, aperture, band * 1.3),
    inner: innerPath(halfWidth, aperture),
    ...(contact > 0.02 ? { seam: seamPath(halfWidth, shape.press) } : {}),
    seamWeight: 0.9 + shape.press * 2.9,
    seamOpacity: contact * (0.32 + shape.press * 0.62),
    ...(upperHeight > 0.5
      ? {
          upperTeeth: {
            x: CX - teethWidth / 2,
            y: CY - aperture,
            width: teethWidth,
            height: upperHeight,
          },
        }
      : {}),
    ...(lowerHeight > 0.5
      ? {
          lowerTeeth: {
            x: CX - teethWidth / 2,
            y: CY + aperture * 0.85 - lowerHeight,
            width: teethWidth,
            height: lowerHeight,
          },
        }
      : {}),
    ...(shape.lipTuck > 0.5
      ? {
          tuckedTeeth: {
            x: CX - halfWidth * 0.72,
            y: CY - 4 - shape.lipTuck * 2,
            width: halfWidth * 1.44,
            height: 3 + shape.lipTuck * 3,
          },
        }
      : {}),
    ...(shape.tongue > 0.25 && shape.tongue < 0.8
      ? {
          tongueInside: {
            cx: CX,
            cy: CY + aperture * 0.4,
            rx: halfWidth * 0.62,
            ry: Math.max(3, aperture * 0.5),
          },
        }
      : {}),
    ...(shape.tongue >= 0.8
      ? {
          tongueOut: {
            cx: CX,
            cy: CY + aperture * 0.1,
            rx: halfWidth * 0.5,
            ry: Math.max(6, aperture * 0.55 + 5),
          },
        }
      : {}),
    protrusion: shape.round,
    lipBand: band,
    jaw: shape.open,
  };
};
