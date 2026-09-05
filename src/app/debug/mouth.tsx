import type { Viseme } from '@/lib/viseme';

type Shape = {
  readonly rx: number;
  readonly ry: number;
  readonly teeth: boolean;
  readonly tongue: boolean;
};

const SHAPES: Readonly<Record<Viseme, Shape>> = {
  REST: { rx: 34, ry: 2, teeth: false, tongue: false },
  BILABIAL: { rx: 31, ry: 3, teeth: false, tongue: false },
  LABIODENTAL: { rx: 28, ry: 8, teeth: true, tongue: false },
  INTERDENTAL: { rx: 26, ry: 11, teeth: true, tongue: true },
  DENTAL: { rx: 24, ry: 9, teeth: true, tongue: false },
  SIBILANT: { rx: 26, ry: 5, teeth: true, tongue: false },
  POSTALVEOLAR: { rx: 18, ry: 13, teeth: true, tongue: false },
  PALATAL: { rx: 28, ry: 10, teeth: true, tongue: false },
  VELAR: { rx: 25, ry: 12, teeth: false, tongue: false },
  A: { rx: 29, ry: 28, teeth: false, tongue: false },
  E: { rx: 33, ry: 16, teeth: true, tongue: false },
  I: { rx: 38, ry: 7, teeth: true, tongue: false },
  O: { rx: 21, ry: 23, teeth: false, tongue: false },
  U: { rx: 14, ry: 16, teeth: false, tongue: false },
};

export const Mouth = ({ viseme }: { viseme: Viseme }) => {
  const shape = SHAPES[viseme];
  return (
    <svg viewBox="0 0 120 100" className="w-full max-w-xs" role="img" aria-label={viseme}>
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
      {shape.tongue && (
        <ellipse
          cx={60}
          cy={50}
          rx={shape.rx * 0.5}
          ry={Math.max(3, shape.ry * 0.45)}
          fill="#d98c8c"
        />
      )}
    </svg>
  );
};
