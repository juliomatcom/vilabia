import type { ReactNode } from 'react';

const INK = '#0e2a36';

const Drawing = ({ children }: { readonly children: ReactNode }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    stroke={INK}
    strokeWidth={3}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className="h-8 w-8"
  >
    {children}
  </svg>
);

export const TOPIC_ART: Readonly<
  Record<string, { readonly color: string; readonly drawing: ReactNode }>
> = {
  paises: {
    color: '#9ad2f7',
    drawing: (
      <Drawing>
        <circle cx={24} cy={24} r={18} />
        <path d="M6 24h36M24 6c-12 10-12 26 0 36M24 6c12 10 12 26 0 36" />
      </Drawing>
    ),
  },
  capitales: {
    color: '#e3c3a0',
    drawing: (
      <Drawing>
        <path d="M6 18 24 7l18 11ZM11 22v15M20 22v15M28 22v15M37 22v15M6 42h36" />
      </Drawing>
    ),
  },
  frutas: {
    color: '#ff9f9f',
    drawing: (
      <Drawing>
        <path d="M24 16c-6-5-16-2-16 9s8 19 12 17c3-1 5-1 8 0 4 2 12-6 12-17s-10-14-16-9Zm0 0c0-5 2-9 7-11" />
      </Drawing>
    ),
  },
  animales: {
    color: '#b5e3a1',
    drawing: (
      <Drawing>
        <path d="M24 26c-7 0-13 9-10 13 3 3 6 0 10 0s7 3 10 0c3-4-3-13-10-13Z" />
        <circle cx={9} cy={23} r={4} />
        <circle cx={18} cy={12} r={4} />
        <circle cx={30} cy={12} r={4} />
        <circle cx={39} cy={23} r={4} />
      </Drawing>
    ),
  },
  dias: {
    color: '#ffd97a',
    drawing: (
      <Drawing>
        <rect x={7} y={10} width={34} height={31} rx={5} />
        <path d="M7 20h34M16 6v8M32 6v8M15 29h2M23 29h2M31 29h2M15 35h2M23 35h2" />
      </Drawing>
    ),
  },
  numeros: {
    color: '#cdb8f8',
    drawing: (
      <Drawing>
        <path d="M7 17l6-5v24M19 17c2-7 13-6 11 2-1 5-11 11-11 17h11M34 14h8l-6 9c10 0 8 15-3 12" />
      </Drawing>
    ),
  },
  meses: {
    color: '#a5e0dc',
    drawing: (
      <Drawing>
        <circle cx={24} cy={24} r={8} />
        <path d="M24 5v6M24 37v6M5 24h6M37 24h6M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4" />
      </Drawing>
    ),
  },
  colores: {
    color: '#f0a6f0',
    drawing: (
      <Drawing>
        <path d="M24 6C13 6 6 14 6 24s8 18 18 18c4 0 5-3 3-6-2-4 0-7 4-7h5c4 0 6-3 6-7C42 13 34 6 24 6Z" />
        <path d="M15 22h.5M22 14h.5M32 16h.5M15 31h.5" />
      </Drawing>
    ),
  },
  comida: {
    color: '#ffc46b',
    drawing: (
      <Drawing>
        <path d="M7 25h34c0 10-7 16-17 16S7 35 7 25ZM16 18c-3-4 3-6 0-11M25 18c-3-4 3-6 0-11M34 18c-3-4 3-6 0-11" />
      </Drawing>
    ),
  },
  cuerpo: {
    color: '#f9b4d0',
    drawing: (
      <Drawing>
        <path d="M14 26V14a3 3 0 0 1 6 0v9V9a3 3 0 0 1 6 0v14V11a3 3 0 0 1 6 0v13-8a3 3 0 0 1 6 0v14c0 8-5 13-13 13-7 0-10-4-15-14-2-4 2-6 4-3Z" />
      </Drawing>
    ),
  },
  ropa: {
    color: '#b3bdf7',
    drawing: (
      <Drawing>
        <path d="M17 7 6 14l4 9 5-2v20h18V21l5 2 4-9-11-7c-2 6-12 6-14 0Z" />
      </Drawing>
    ),
  },
  casa: {
    color: '#e6ec8a',
    drawing: (
      <Drawing>
        <path d="M6 22 24 7l18 15M11 19v22h26V19M20 41V29h8v12" />
      </Drawing>
    ),
  },
  familia: {
    color: '#ffb59c',
    drawing: (
      <Drawing>
        <circle cx={16} cy={13} r={6} />
        <circle cx={34} cy={19} r={5} />
        <path d="M5 41c0-12 4-18 11-18s11 6 11 18M26 41c0-9 3-13 8-13s9 4 9 13" />
      </Drawing>
    ),
  },
  profesiones: {
    color: '#d3dbe0',
    drawing: (
      <Drawing>
        <rect x={6} y={16} width={36} height={25} rx={4} />
        <path d="M17 16v-5c0-2 1-3 3-3h8c2 0 3 1 3 3v5M6 27h36" />
      </Drawing>
    ),
  },
  transportes: {
    color: '#8fd9a0',
    drawing: (
      <Drawing>
        <path d="M7 34V24l5-11h24l5 11v10ZM7 24h34M13 34v6M35 34v6M13 29h3M32 29h3" />
      </Drawing>
    ),
  },
};
