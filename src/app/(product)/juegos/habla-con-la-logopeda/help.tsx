import type { ReactNode } from 'react';
import { MuteIcon, RefreshIcon } from '@/components/icons';

const ROUND =
  'flex h-12 w-12 items-center justify-center rounded-full bg-surface text-brand ring-2 ring-brand';
const PILL = 'rounded-full px-3 py-2 text-sm font-bold text-ink';

const ITEMS: readonly {
  readonly title: string;
  readonly text: string;
  readonly sign: ReactNode;
}[] = [
  {
    title: 'Te está preguntando',
    text: 'Si sale este símbolo, es una pregunta. Si no sale, te está contando algo.',
    sign: <span className={`${ROUND} text-2xl font-black`}>?</span>,
  },
  {
    title: 'Repetir',
    text: 'Mira otra vez la última frase, todas las veces que quieras.',
    sign: (
      <span className={ROUND}>
        <RefreshIcon className="h-6 w-6" />
      </span>
    ),
  },
  {
    title: 'Pista',
    text: 'Te enseña lo que ha dicho. Esa frase no cuenta como entendida sin pista.',
    sign: <span className={`${PILL} bg-tile`}>Pista</span>,
  },
  {
    title: '¿No la entiendes?',
    text: 'Escribe «no entiendo» y te lo dirá de una forma más fácil.',
    sign: <span className={`${PILL} bg-card-2`}>No entiendo</span>,
  },
  {
    title: 'Sonido',
    text: 'Empieza sin voz para que leas los labios. Púlsalo si quieres oírla.',
    sign: (
      <span className={ROUND}>
        <MuteIcon className="h-6 w-6" />
      </span>
    ),
  },
  {
    title: 'Tamaño de la letra',
    text: 'Haz más grande o más pequeña la letra del chat.',
    sign: <span className={`${PILL} bg-surface ring-1 ring-edge`}>A− A+</span>,
  },
];

export const Help = () => (
  <section
    aria-labelledby="logopeda-ayuda"
    className="rounded-4xl border border-edge bg-panel p-6 text-ink shadow-md"
  >
    <h2 id="logopeda-ayuda" className="text-xl font-black">
      Cómo funciona
    </h2>
    <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
      {ITEMS.map(({ title, text, sign }) => (
        <li key={title} className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex min-h-12 w-20 shrink-0 items-center justify-center text-center leading-tight"
          >
            {sign}
          </span>
          <div>
            <h3 className="text-base font-bold">{title}</h3>
            <p className="mt-1 text-base leading-snug text-ink-soft">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);
