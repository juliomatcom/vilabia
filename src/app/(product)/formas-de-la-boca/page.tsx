import type { Metadata } from 'next';
import Link from 'next/link';
import { VisemeLegend } from '@/components/viseme-legend';

export const metadata: Metadata = {
  title: 'Las catorce formas de la boca, con sus letras y sus sonidos',
  description:
    'Guía para empezar a leer los labios en español: las 14 formas visibles que hace la boca al hablar, qué letras y sonidos produce cada una, y cuáles se confunden entre sí.',
  keywords: [
    'lectura labial',
    'leer los labios',
    'formas de la boca',
    'visemas',
    'fonemas visibles',
    'lectura labiofacial',
    'logopedia',
    'pérdida auditiva',
    'hipoacusia',
  ],
  alternates: { canonical: '/formas-de-la-boca' },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'LearningResource',
  name: 'Las catorce formas de la boca',
  description:
    'Las 14 formas visibles que hace la boca al hablar español, con sus letras, sus sonidos y una palabra de ejemplo para cada una.',
  inLanguage: 'es-ES',
  learningResourceType: 'Guía',
  educationalLevel: 'Principiante',
  teaches: 'Lectura labial en español',
  isAccessibleForFree: true,
  url: 'https://vilabia.com/formas-de-la-boca',
};

const CONFUSABLE: readonly { readonly pair: string; readonly note: string }[] = [
  {
    pair: 'p · b · m',
    note: '«pala», «bala» y «mala» son idénticas en los labios. Lo que las separa —la voz y el aire por la nariz— no se ve. Se adivinan por contexto.',
  },
  {
    pair: 'r · rr',
    note: '«pero» y «perro» hacen la misma forma. La vibración de la lengua no llega a los labios.',
  },
  {
    pair: 'c · qu · g · j',
    note: 'Los sonidos de fondo casi no se aprecian. La boca solo toma la forma de la vocal que va al lado; esa vocal es la pista.',
  },
  {
    pair: 's · z',
    note: 'Solo se distinguen con distinción (centro y norte de España). Con seseo, «casa» y «caza» se ven y suenan igual.',
  },
];

export default function FormasDeLaBoca() {
  return (
    <div className="flex flex-1 flex-col gap-8 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />

      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl lg:text-4xl">
          Las catorce formas de la boca
        </h1>
        <p className="text-base text-ink-soft">
          Con sus letras y sus sonidos. Leer los labios empieza aquí: reconocer las formas que hace
          la boca al hablar.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl bg-surface p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Qué lees cuando lees los labios</h2>
        <p className="text-sm text-ink-soft sm:text-base">
          No lees letras: lees formas. La boca no dibuja la ortografía, hace un gesto por cada
          sonido. El español tiene unos veinticuatro sonidos, pero desde fuera solo se distinguen
          catorce formas. Varios sonidos comparten forma porque el ojo no ve lo que pasa dentro: si
          vibran las cuerdas vocales, si el aire sale por la nariz, si la lengua trabaja al fondo.
        </p>
        <p className="text-sm text-ink-soft sm:text-base">
          Aprender estas catorce es la base. A partir de ahí, el contexto de la conversación, el
          tema y la expresión de la cara rellenan los huecos que la boca deja sin resolver.
        </p>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-surface p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Las catorce formas</h2>
        <p className="text-sm text-ink-soft sm:text-base">
          Cada fila es una forma. La misma forma la producen varias letras y varios sonidos.{' '}
          <span className="font-semibold text-ink">Letras</span> es cómo se escribe;{' '}
          <span className="font-semibold text-ink">Sonidos</span> es cómo se pronuncia, entre barras
          y en alfabeto fonético; <span className="font-semibold text-ink">Ejemplo</span> es una
          palabra donde la forma se ve bien.
        </p>
        <VisemeLegend className="text-ink" />
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-surface p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Las que se confunden de serie</h2>
        <p className="text-sm text-ink-soft sm:text-base">
          Algunas formas no se pueden separar solo mirando. No es un defecto del método: es el
          límite de la lectura labial, y saber cuáles son ya es media batalla.
        </p>
        <dl className="flex flex-col gap-3">
          {CONFUSABLE.map(({ pair, note }) => (
            <div
              key={pair}
              className="flex flex-col gap-1 rounded-xl bg-panel p-4 sm:flex-row sm:gap-4"
            >
              <dt className="shrink-0 font-mono text-sm font-semibold text-ink sm:w-32">{pair}</dt>
              <dd className="text-sm text-ink-soft">{note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl bg-hero p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-ink sm:text-2xl">Cómo practicar esto</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-ink/90 sm:text-base">
          <li>
            Ponte frente a alguien —o frente a un espejo— y observa una sola forma cada vez, sin
            prisa.
          </li>
          <li>
            Empieza por las más distintas entre sí: <strong className="text-ink">a</strong>,{' '}
            <strong className="text-ink">o</strong>, <strong className="text-ink">u</strong>,{' '}
            <strong className="text-ink">m</strong>, <strong className="text-ink">f</strong>. Deja
            las parecidas para el final.
          </li>
          <li>
            Cuando reconozcas las formas sueltas, pásalas a palabras: ahí es donde el contexto
            empieza a ayudar.
          </li>
        </ol>
        <Link
          href="/juegos"
          className="self-start rounded-full bg-brand px-6 py-3 text-sm font-bold tracking-wide text-white uppercase shadow-md transition-colors hover:bg-brand-deep"
        >
          Practicar con el juego
        </Link>
      </section>
    </div>
  );
}
