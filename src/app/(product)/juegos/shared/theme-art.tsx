import type { ReactNode } from 'react';
import type { GameThemeId } from '@/lib/application/games/frases/shared';

const INK = '#0e2a36';
const WHITE = '#ffffff';
const RED = '#e2504d';
const TEAL = '#4eafb2';
const YELLOW = '#ffd05a';
const SKIN = '#d9a074';

type ThemeArt = { readonly tile: string; readonly drawing: ReactNode };

const ART: Readonly<Record<string, ThemeArt>> = {
  saludos: {
    tile: '#ffd97a',
    drawing: (
      <>
        <path
          d="M14 8h36a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H32L20 55V44h-6a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z"
          fill={WHITE}
        />
        <path d="M24 19v4M40 19v4" />
        <path d="M22 29c4 8 16 8 20 0Z" fill={RED} />
      </>
    ),
  },
  casa: {
    tile: '#ffb59c',
    drawing: (
      <>
        <path d="M13 29v26h38V29" fill={WHITE} />
        <path d="M6 32 32 9l26 23Z" fill={RED} />
        <path d="M27 55V41h10v14" fill={YELLOW} />
      </>
    ),
  },
  medico: {
    tile: '#a5e0dc',
    drawing: (
      <>
        <path d="M23 18v-6h18v6" />
        <rect x="7" y="18" width="50" height="36" rx="6" fill={WHITE} />
        <path d="M28 26h8v6h6v8h-6v6h-8v-6h-6v-8h6Z" fill={RED} />
      </>
    ),
  },
  bar: {
    tile: '#e3c3a0',
    drawing: (
      <>
        <path d="M24 8c-4 5 4 7 0 12M36 8c-4 5 4 7 0 12" />
        <path d="M47 30h5a6 6 0 0 1 0 13h-6" />
        <path d="M12 26h36v12a12 12 0 0 1-12 12H24a12 12 0 0 1-12-12Z" fill={WHITE} />
        <path d="M7 56h46" />
      </>
    ),
  },
  compras: {
    tile: '#b5e3a1',
    drawing: (
      <>
        <path d="M18 27 15 11l9 5 4-9 5 9 8-6-2 17Z" fill={TEAL} />
        <path d="M44 27V11a4 4 0 0 1 8 0v16" fill={YELLOW} />
        <path d="M9 26h46l-5 30H14Z" fill={WHITE} />
        <path d="M24 35v12M32 35v12M40 35v12" />
      </>
    ),
  },
  familia: {
    tile: '#f9b4d0',
    drawing: (
      <>
        <path d="M5 56V42a12 12 0 0 1 24 0v14" fill={TEAL} />
        <path d="M35 56V42a12 12 0 0 1 24 0v14" fill={YELLOW} />
        <circle cx="17" cy="20" r="9" fill={SKIN} />
        <circle cx="47" cy="20" r="9" fill={SKIN} />
        <path d="M22 57v-5a10 10 0 0 1 20 0v5Z" fill={RED} />
        <circle cx="32" cy="36" r="7" fill={SKIN} />
      </>
    ),
  },
  trabajo: {
    tile: '#b9c9f5',
    drawing: (
      <>
        <rect x="12" y="11" width="40" height="30" rx="4" fill={WHITE} />
        <path d="M20 33v-5M28 33V22M36 33v-8M44 33V18" stroke={TEAL} strokeWidth={4} />
        <path d="M5 46h54l-4 8H9Z" fill={YELLOW} />
      </>
    ),
  },
  transporte: {
    tile: '#9ad2f7',
    drawing: (
      <>
        <rect x="9" y="9" width="46" height="40" rx="7" fill={RED} />
        <path d="M15 17h34v15H15ZM32 17v15" fill={WHITE} />
        <circle cx="19" cy="49" r="6" fill={INK} />
        <circle cx="45" cy="49" r="6" fill={INK} />
        <path d="M17 40h4M43 40h4" stroke={YELLOW} strokeWidth={4} />
      </>
    ),
  },
  planes: {
    tile: '#cdb8f8',
    drawing: (
      <>
        <rect x="9" y="13" width="46" height="43" rx="5" fill={WHITE} />
        <path d="M9 25h46v-7a5 5 0 0 0-5-5H14a5 5 0 0 0-5 5Z" fill={RED} />
        <path d="M21 8v9M43 8v9" />
        <path
          d="m32 30 3 6.2 7 .8-5 4.7 1.3 6.800L32 45l-6.3 3.500L27 41.7 22 37l7-.8Z"
          fill={YELLOW}
        />
      </>
    ),
  },
  futbol: {
    tile: '#8fd9a0',
    drawing: (
      <>
        <circle cx="32" cy="32" r="24" fill={WHITE} />
        <path d="m32 22 9.5 7-3.6 11H26.100L22.5 29Z" fill={INK} />
        <path d="M32 22V8M41.5 29l13-5M37.9 40l8 12M26.1 40l-8 12M22.5 29l-13-5" />
      </>
    ),
  },
  'frases-largas': {
    tile: '#d3dbe0',
    drawing: (
      <>
        <path
          d="M10 9h44a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H27L16 57V47h-6a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5Z"
          fill={WHITE}
        />
        <path d="M14 19h36M14 28h36M14 37h22" stroke={TEAL} strokeWidth={4} />
      </>
    ),
  },
};

const PLAIN: ThemeArt = { tile: '#d3dbe0', drawing: null };

export const hasThemeArt = (theme: GameThemeId): boolean => theme in ART;

export const themeTile = (theme: GameThemeId): string => (ART[theme] ?? PLAIN).tile;

export const ThemeDrawing = ({
  theme,
  className,
}: {
  readonly theme: GameThemeId;
  readonly className: string;
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke={INK}
    strokeWidth={2.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {(ART[theme] ?? PLAIN).drawing}
  </svg>
);
