import type { Viseme } from '@/lib/viseme';

type Shape = {
  readonly rx: number;
  readonly ry: number;
  readonly teeth?: boolean;
  readonly rounded?: boolean;
  readonly tongueTip?: boolean;
  readonly tongueBody?: boolean;
  readonly lipBite?: boolean;
};

const SHAPES: Readonly<Record<Viseme, Shape>> = {
  REST: { rx: 30, ry: 2 },
  BILABIAL: { rx: 27, ry: 3 },
  LABIODENTAL: { rx: 26, ry: 7, teeth: true, lipBite: true },
  INTERDENTAL: { rx: 25, ry: 10, teeth: true, tongueTip: true },
  DENTAL: { rx: 23, ry: 9, teeth: true, tongueBody: true },
  SIBILANT: { rx: 25, ry: 5, teeth: true },
  POSTALVEOLAR: { rx: 17, ry: 12, teeth: true, rounded: true },
  PALATAL: { rx: 26, ry: 11, teeth: true, tongueBody: true },
  VELAR: { rx: 24, ry: 13 },
  A: { rx: 34, ry: 27 },
  E: { rx: 32, ry: 15, teeth: true },
  I: { rx: 37, ry: 7, teeth: true },
  O: { rx: 18, ry: 23, rounded: true },
  U: { rx: 12, ry: 14, rounded: true },
};

export const Mouth = ({ viseme, decorative }: { viseme: Viseme; decorative?: boolean }) => {
  const shape = SHAPES[viseme];
  return (
    <svg
      viewBox="0 0 120 100"
      className="w-full max-w-xs"
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': viseme })}
    >
      {shape.rounded && (
        <ellipse
          cx={60}
          cy={50}
          rx={shape.rx + 11}
          ry={shape.ry + 9}
          fill="none"
          stroke="#c2787a"
          strokeWidth={3}
          opacity={0.45}
        />
      )}
      <ellipse
        cx={60}
        cy={50}
        rx={shape.rx}
        ry={shape.ry}
        fill="#40191b"
        stroke="#c2787a"
        strokeWidth={7}
        strokeLinejoin="round"
      />
      {shape.teeth && (
        <rect
          x={60 - shape.rx * 0.68}
          y={50 - shape.ry}
          width={shape.rx * 1.36}
          height={Math.min(6, shape.ry)}
          fill="#f6f5f2"
        />
      )}
      {shape.lipBite && (
        <rect x={60 - shape.rx * 0.6} y={50 - 1} width={shape.rx * 1.2} height={4} fill="#f6f5f2" />
      )}
      {shape.tongueBody && (
        <ellipse
          cx={60}
          cy={50 + shape.ry * 0.35}
          rx={shape.rx * 0.62}
          ry={Math.max(3, shape.ry * 0.4)}
          fill="#d98c8c"
        />
      )}
      {shape.tongueTip && (
        <ellipse
          cx={60}
          cy={50}
          rx={shape.rx * 0.5}
          ry={Math.max(4, shape.ry * 0.5)}
          fill="#d98c8c"
        />
      )}
    </svg>
  );
};
